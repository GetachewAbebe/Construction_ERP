<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\InventoryItem;
use App\Models\MaterialIssue;
use App\Models\MaterialIssueItem;
use App\Models\MaterialReturn;
use App\Models\MaterialReturnItem;
use App\Models\User;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\Postings\StockPostings;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Unused materials coming back from site: stock is received at the cost it was issued at,
 * and the project (and cost code) charged by the issue is credited.
 *
 * @phpstan-type ReturnData array{return_date: string, returned_by_name: string, reason?: string|null, items: array<int, array{material_issue_item_id: int|string, quantity: float|int|string}>}
 */
class MaterialReturnService
{
    public function __construct(
        private readonly InventoryService $stock,
        private readonly StockPostings $stockPostings,
    ) {}

    /**
     * @param  ReturnData  $data
     */
    public function record(MaterialIssue $issue, array $data, User $user): MaterialReturn
    {
        if ($data['return_date'] < $issue->issue_date->toDateString()) {
            throw ValidationException::withMessages(['return_date' => 'A return cannot be dated before the issue.']);
        }

        return DB::transaction(function () use ($issue, $data, $user) {
            $return = MaterialReturn::create([
                'return_no' => MaterialReturn::nextNumber(),
                'material_issue_id' => $issue->id,
                'return_date' => $data['return_date'],
                'returned_by_name' => $data['returned_by_name'],
                'reason' => $data['reason'] ?? null,
                'received_by' => $user->id,
                'total_value' => 0,
            ]);

            $totalCents = 0;
            $lines = 0;
            foreach ($data['items'] as $i => $row) {
                $qty = InventoryService::roundQty((float) $row['quantity']);
                if ($qty <= 0) {
                    continue;
                }

                /** @var MaterialIssueItem|null $line */
                $line = MaterialIssueItem::where('material_issue_id', $issue->id)->whereKey((int) $row['material_issue_item_id'])->lockForUpdate()->first();
                if (! $line) {
                    throw ValidationException::withMessages(["items.{$i}.material_issue_item_id" => 'Line does not belong to this issue voucher.']);
                }
                $returnable = round((float) $line->quantity - (float) $line->returned_quantity, 3);
                if ($qty > $returnable + 0.0005) {
                    throw ValidationException::withMessages(["items.{$i}.quantity" => "{$line->item_name}: only {$returnable} {$line->unit_of_measurement} can still be returned."]);
                }

                $item = InventoryItem::findOrFail($line->inventory_item_id);
                $log = $this->stock->receive($item, $qty, (float) $line->unit_cost, 'material_return', "Returned from site ({$return->return_no}, issue {$issue->issue_no})", $return, $issue->project_id);
                $value = (float) $log->value;
                $totalCents += Ledger::toCents($value);
                $lines++;

                $line->update(['returned_quantity' => round((float) $line->returned_quantity + $qty, 3)]);
                MaterialReturnItem::create([
                    'material_return_id' => $return->id,
                    'material_issue_item_id' => $line->id,
                    'inventory_item_id' => $item->id,
                    'quantity' => $qty,
                    'unit_cost' => (float) $line->unit_cost,
                    'value' => $value,
                ]);
            }

            if ($lines === 0) {
                throw ValidationException::withMessages(['items' => 'Enter a returned quantity for at least one line.']);
            }

            $return->update(['total_value' => $totalCents / 100]);
            $this->stockPostings->materialReturned($return->load('issue'));

            return $return;
        });
    }
}
