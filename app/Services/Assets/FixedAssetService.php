<?php

declare(strict_types=1);

namespace App\Services\Assets;

use App\Enums\FixedAssetStatus;
use App\Models\DepreciationLine;
use App\Models\DepreciationRun;
use App\Models\FixedAsset;
use App\Models\InventoryItem;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\InventoryService;
use App\Services\Ledger\Ledger;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Fixed-asset lifecycle: capitalisation, monthly straight-line depreciation, disposal.
 *
 * @phpstan-type AssetData array{name: string, category: string, serial_number?: string|null, description?: string|null, equipment_id?: int|string|null, project_id?: int|string|null, acquired_via: string, inventory_item_id?: int|string|null, acquisition_date: string, cost?: float|int|string|null, residual_value?: float|int|string|null, useful_life_months: int|string, opening_accumulated_depreciation?: float|int|string|null}
 * @phpstan-type DisposalData array{disposed_at: string, proceeds?: float|int|string|null, payment_method?: string|null}
 */
class FixedAssetService
{
    public function __construct(
        private readonly Ledger $ledger,
        private readonly InventoryService $stock,
    ) {}

    /**
     * @param  AssetData  $data
     */
    public function register(array $data, User $user): FixedAsset
    {
        return DB::transaction(function () use ($data, $user) {
            $via = $data['acquired_via'];
            $cost = round((float) ($data['cost'] ?? 0), 2);
            $openingAccumulated = $via === 'opening' ? round((float) ($data['opening_accumulated_depreciation'] ?? 0), 2) : 0.0;
            $creditRole = match ($via) {
                'opening' => 'opening_balance_equity',
                'cash' => 'cash',
                'bank' => 'bank',
                default => 'inventory',
            };

            $asset = new FixedAsset([
                'asset_no' => FixedAsset::nextNumber(),
                'name' => $data['name'],
                'category' => $data['category'],
                'serial_number' => $data['serial_number'] ?? null,
                'description' => $data['description'] ?? null,
                'equipment_id' => ! empty($data['equipment_id']) ? (int) $data['equipment_id'] : null,
                'project_id' => ! empty($data['project_id']) ? (int) $data['project_id'] : null,
                'acquired_via' => $via,
                'acquisition_date' => $data['acquisition_date'],
                'residual_value' => round((float) ($data['residual_value'] ?? 0), 2),
                'useful_life_months' => (int) $data['useful_life_months'],
                'status' => FixedAssetStatus::Active,
                'created_by' => $user->id,
            ]);

            $stockLog = null;
            if ($via === 'inventory') {
                // Take the item out of stock; its stock value becomes the asset cost.
                $item = InventoryItem::findOrFail((int) ($data['inventory_item_id'] ?? 0));
                $asset->inventory_item_id = $item->id;
                $stockLog = $this->stock->issue($item, 1, 'capitalised', "Moved to fixed assets as {$asset->asset_no}");
                $stockValue = abs((float) $stockLog->value);
                if ($stockValue > 0) {
                    $cost = $stockValue;
                } else {
                    // Never costed in inventory: value it now against opening balance equity.
                    $creditRole = 'opening_balance_equity';
                }
            }

            if ($cost <= 0) {
                throw ValidationException::withMessages(['cost' => 'Enter the asset cost.']);
            }
            if ((float) $asset->residual_value >= $cost) {
                throw ValidationException::withMessages(['residual_value' => 'Residual value must be less than the cost.']);
            }
            if ($openingAccumulated > $cost - (float) $asset->residual_value) {
                throw ValidationException::withMessages(['opening_accumulated_depreciation' => 'Depreciation to date cannot exceed cost less residual value.']);
            }

            $asset->fill(['cost' => $cost, 'accumulated_depreciation' => $openingAccumulated]);
            if ($asset->remainingDepreciable() <= 0) {
                $asset->status = FixedAssetStatus::FullyDepreciated;
            }
            $asset->save();
            $stockLog?->update(['source_type' => FixedAsset::class, 'source_id' => $asset->id]);

            $this->ledger->post(
                $asset->acquisition_date,
                "Fixed asset {$asset->asset_no}: {$asset->name}",
                [
                    ['account' => 'fixed_assets', 'debit' => $cost, 'memo' => $asset->name],
                    ['account' => 'accumulated_depreciation', 'credit' => $openingAccumulated, 'memo' => 'Depreciation before go-live'],
                    ['account' => $creditRole, 'credit' => round($cost - $openingAccumulated, 2), 'memo' => match ($via) {
                        'opening' => 'Opening balance',
                        'inventory' => 'Moved from inventory',
                        default => 'Purchase',
                    }],
                ],
                $asset,
                'acquired',
                $asset->project_id,
                $user->id,
            );

            return $asset;
        });
    }

    /**
     * Depreciation due for a month, per asset (preview, no writes).
     *
     * @return list<array{asset: FixedAsset, amount: float}>
     */
    public function preview(string $period): array
    {
        $end = Carbon::parse($period.'-01')->endOfMonth();
        $rows = [];

        $assets = FixedAsset::where('status', FixedAssetStatus::Active)
            ->whereDate('acquisition_date', '<=', $end)
            ->orderBy('asset_no')
            ->get();

        foreach ($assets as $asset) {
            $remaining = $asset->remainingDepreciable();
            $amount = min($asset->monthly_depreciation, $remaining);
            // Final month absorbs rounding so the asset lands exactly on its residual value.
            if ($remaining - $amount < 0.01) {
                $amount = $remaining;
            }
            if ($amount > 0) {
                $rows[] = ['asset' => $asset, 'amount' => round($amount, 2)];
            }
        }

        return $rows;
    }

    public function nextPeriod(): ?string
    {
        $last = DepreciationRun::orderByDesc('period')->value('period');

        return $last ? Carbon::parse($last.'-01')->addMonthNoOverflow()->format('Y-m') : null;
    }

    /**
     * Post depreciation for a month. Months must be run in order, once each.
     */
    public function run(string $period, User $user): DepreciationRun
    {
        $expected = $this->nextPeriod();
        if ($expected !== null && $period !== $expected) {
            throw new ApprovalException("Depreciation must be run month by month. The next month to run is {$expected}.");
        }
        if (Carbon::parse($period.'-01')->isAfter(now()->startOfMonth())) {
            throw new ApprovalException('Depreciation cannot be run for a future month.');
        }

        return DB::transaction(function () use ($period, $user) {
            $rows = $this->preview($period);
            $total = array_sum(array_map(fn (array $r) => Ledger::toCents($r['amount']), $rows)) / 100;

            $run = DepreciationRun::create([
                'period' => $period,
                'total_amount' => $total,
                'asset_count' => count($rows),
                'posted_by' => $user->id,
            ]);

            $byProject = [];
            foreach ($rows as ['asset' => $asset, 'amount' => $amount]) {
                /** @var FixedAsset $locked */
                $locked = FixedAsset::whereKey($asset->id)->lockForUpdate()->firstOrFail();
                $accumulated = round((float) $locked->accumulated_depreciation + $amount, 2);
                $locked->update([
                    'accumulated_depreciation' => $accumulated,
                    'status' => $locked->remainingDepreciable() - $amount < 0.01 ? FixedAssetStatus::FullyDepreciated : FixedAssetStatus::Active,
                ]);
                DepreciationLine::create(['depreciation_run_id' => $run->id, 'fixed_asset_id' => $locked->id, 'amount' => $amount, 'accumulated_after' => $accumulated]);
                $key = $locked->project_id ?? 0;
                $byProject[$key] = ($byProject[$key] ?? 0) + Ledger::toCents($amount);
            }

            if ($total > 0) {
                $lines = [];
                foreach ($byProject as $projectId => $cents) {
                    $lines[] = ['account' => 'depreciation_expense', 'debit' => $cents / 100, 'project_id' => $projectId ?: null, 'memo' => "Depreciation {$period}"];
                }
                $lines[] = ['account' => 'accumulated_depreciation', 'credit' => $total, 'memo' => "Depreciation {$period}"];

                $this->ledger->post(Carbon::parse($period.'-01')->endOfMonth(), "Depreciation {$period}", $lines, $run, 'depreciated', null, $user->id);
            }

            return $run;
        });
    }

    /**
     * @param  DisposalData  $data
     */
    public function dispose(FixedAsset $asset, array $data, User $user): FixedAsset
    {
        return DB::transaction(function () use ($asset, $data, $user) {
            /** @var FixedAsset $locked */
            $locked = FixedAsset::whereKey($asset->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === FixedAssetStatus::Disposed) {
                throw new ApprovalException("{$locked->asset_no} is already disposed.");
            }

            $proceeds = round((float) ($data['proceeds'] ?? 0), 2);
            $nbv = $locked->net_book_value;
            $gain = round($proceeds - $nbv, 2);

            $locked->update([
                'status' => FixedAssetStatus::Disposed,
                'disposed_at' => $data['disposed_at'],
                'disposal_proceeds' => $proceeds,
                'disposal_gain_loss' => $gain,
            ]);

            $this->ledger->post(
                $data['disposed_at'],
                "Disposal of {$locked->asset_no}: {$locked->name}",
                [
                    ['account' => ($data['payment_method'] ?? 'Bank Transfer') === 'Cash' ? 'cash' : 'bank', 'debit' => $proceeds, 'memo' => 'Sale proceeds'],
                    ['account' => 'accumulated_depreciation', 'debit' => (float) $locked->accumulated_depreciation, 'memo' => 'Remove depreciation'],
                    ['account' => 'disposal_loss', 'debit' => max(0.0, -$gain), 'memo' => 'Loss on disposal'],
                    ['account' => 'fixed_assets', 'credit' => (float) $locked->cost, 'memo' => 'Remove cost'],
                    ['account' => 'disposal_gain', 'credit' => max(0.0, $gain), 'memo' => 'Gain on disposal'],
                ],
                $locked,
                'disposed',
                $locked->project_id,
                $user->id,
            );

            return $locked;
        });
    }
}
