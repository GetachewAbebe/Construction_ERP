<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\InventoryItem;
use App\Models\InventoryLog;
use App\Models\User;
use App\Models\Warehouse;
use App\Notifications\LowStockNotification;
use App\Services\Ledger\Postings\StockPostings;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use InvalidArgumentException;

/**
 * The only writer of stock. Every movement locks the stock row, keeps the
 * moving-average unit cost, and writes a valued line to the stock ledger
 * (inventory_logs). Movements that change the value of stock without a
 * business document (adjustments, opening valuation) are posted to the GL here;
 * document-driven movements (GRN, issues, work orders) are posted by their document.
 */
class InventoryService
{
    public function __construct(private readonly StockPostings $stockPostings) {}

    /** Stock is stored as decimal(14,3). */
    public const QTY_PRECISION = 3;

    /** Unit cost is stored as decimal(16,4). */
    public const COST_PRECISION = 4;

    public static function roundQty(float $qty): float
    {
        return round($qty, self::QTY_PRECISION);
    }

    /**
     * Stock in at a known unit cost (goods receipt, transfer in, opening entry).
     * Updates the moving-average cost.
     */
    public function receive(InventoryItem $item, float $qty, float $unitCost, string $reason, ?string $remarks = null, ?Model $source = null, ?int $projectId = null): InventoryLog
    {
        $qty = self::roundQty($qty);
        if ($qty <= 0) {
            throw new StockException('Received quantity must be positive.');
        }

        return DB::transaction(function () use ($item, $qty, $unitCost, $reason, $remarks, $source, $projectId) {
            $locked = $this->lock($item);
            $previous = (float) $locked->quantity;
            $owned = $locked->ownedQuantity();
            $oldCost = (float) $locked->unit_cost;

            $newCost = $owned + $qty > 0
                ? ($owned * $oldCost + $qty * $unitCost) / ($owned + $qty)
                : $unitCost;

            $locked->update([
                'quantity' => self::roundQty($previous + $qty),
                'unit_cost' => round($newCost, self::COST_PRECISION),
            ]);

            return $this->log($locked, $qty, $previous, $unitCost, round($qty * $unitCost, 2), $reason, $remarks, $source, $projectId);
        });
    }

    /**
     * Stock out at the current moving-average cost (material issue, work order, transfer out).
     * Refuses to take more than is on hand. Items that have never been costed are valued at
     * $fallbackUnitCost (e.g. the price typed on a work order) so the books still move.
     */
    public function issue(InventoryItem $item, float $qty, string $reason, ?string $remarks = null, ?Model $source = null, ?int $projectId = null, ?float $fallbackUnitCost = null): InventoryLog
    {
        $qty = self::roundQty($qty);
        if ($qty <= 0) {
            throw new StockException('Issued quantity must be positive.');
        }

        return DB::transaction(function () use ($item, $qty, $reason, $remarks, $source, $projectId, $fallbackUnitCost) {
            $locked = $this->lock($item);
            $previous = (float) $locked->quantity;

            if ($qty > $previous + 0.0005) {
                throw new StockException(sprintf(
                    'Not enough %s in %s: %s %s on hand, %s requested.',
                    $locked->name,
                    $locked->store_location ?: 'store',
                    $this->num($previous),
                    $locked->unit_of_measurement,
                    $this->num($qty)
                ));
            }

            $cost = (float) $locked->unit_cost > 0 ? (float) $locked->unit_cost : (float) ($fallbackUnitCost ?? 0);
            $locked->update(['quantity' => self::roundQty($previous - $qty)]);

            $log = $this->log($locked, -$qty, $previous, $cost, -round($qty * $cost, 2), $reason, $remarks, $source, $projectId);
            $this->checkLowStock($locked);

            return $log;
        });
    }

    /**
     * Move stock to another warehouse at its current cost. The same item number in the
     * target warehouse is used (or created). No ledger effect: one inventory account.
     */
    public function transfer(InventoryItem $item, Warehouse $to, float $qty, ?string $remarks = null): InventoryItem
    {
        if ($item->warehouse_id === $to->id) {
            throw new StockException('Choose a different warehouse to transfer to.');
        }

        return DB::transaction(function () use ($item, $to, $qty, $remarks) {
            $target = InventoryItem::where('warehouse_id', $to->id)->where('item_no', $item->item_no)->lockForUpdate()->first();
            if (! $target) {
                $target = InventoryItem::create([
                    'item_no' => $item->item_no,
                    'name' => $item->name,
                    'description' => $item->description,
                    'classification_id' => $item->classification_id,
                    'category' => $item->category,
                    'unit_of_measurement' => $item->unit_of_measurement,
                    'vendor_id' => $item->vendor_id,
                    'status' => $item->status,
                    'quantity' => 0,
                    'unit_cost' => 0,
                    'warehouse_id' => $to->id,
                    'store_location' => $to->name,
                    'in_date' => now()->toDateString(),
                ]);
            }

            $from = $item->warehouse->name ?? $item->store_location;
            $out = $this->issue($item, $qty, 'transfer_out', trim("To {$to->name}. {$remarks}"));
            $this->receive($target, $qty, (float) $out->unit_cost, 'transfer_in', trim("From {$from}. {$remarks}"));

            return $target->refresh();
        });
    }

    /**
     * Stock count correction. The value difference is posted to inventory adjustments.
     */
    public function adjustQuantity(InventoryItem $item, float $newQuantity, string $reason, ?string $remarks = null): void
    {
        $newQuantity = self::roundQty($newQuantity);
        if ($newQuantity < 0) {
            throw new InvalidArgumentException('Quantity cannot be negative.');
        }

        DB::transaction(function () use ($item, $newQuantity, $reason, $remarks) {
            $locked = $this->lock($item);
            $previous = (float) $locked->quantity;
            $change = self::roundQty($newQuantity - $previous);
            if ($change == 0.0) {
                return;
            }

            $cost = (float) $locked->unit_cost;
            $locked->update(['quantity' => $newQuantity]);
            $log = $this->log($locked, $change, $previous, $cost, round($change * $cost, 2), $reason, $remarks);

            $this->stockPostings->inventoryRevalued($log, 'inventory_adjustments', "Stock adjustment: {$locked->name} ({$locked->store_location})");
            $this->checkLowStock($locked);
        });
    }

    /**
     * First valuation of stock that was entered without a cost (data from before costing).
     * Posts the value against opening balance equity.
     */
    public function setOpeningCost(InventoryItem $item, float $unitCost): void
    {
        DB::transaction(function () use ($item, $unitCost) {
            $locked = $this->lock($item);
            if ((float) $locked->unit_cost > 0) {
                throw new StockException("{$locked->name} already has a cost; it changes only through receipts.");
            }
            if ($unitCost <= 0) {
                throw new StockException('Opening unit cost must be positive.');
            }

            $owned = $locked->ownedQuantity();
            $locked->update(['unit_cost' => round($unitCost, self::COST_PRECISION)]);
            if ($owned <= 0) {
                return;
            }

            $log = $this->log($locked, 0, (float) $locked->quantity, $unitCost, round($owned * $unitCost, 2), 'opening_valuation', "Opening cost for {$this->num($owned)} {$locked->unit_of_measurement}");
            $this->stockPostings->inventoryRevalued($log, 'opening_balance_equity', "Opening stock valuation: {$locked->name} ({$locked->store_location})");
        });
    }

    /**
     * Tools lent out / returned. The company still owns them, so value and cost are unchanged.
     */
    public function logLoanChange(InventoryItem $item, float $amount, string $reason, ?string $remarks = null): void
    {
        DB::transaction(function () use ($item, $amount, $reason, $remarks) {
            $locked = $this->lock($item);
            $previous = (float) $locked->quantity;
            $amount = self::roundQty($amount);
            $new = self::roundQty($previous + $amount);

            if ($new < 0) {
                throw new InvalidArgumentException("Cannot reduce stock below zero for {$locked->name}. Available: {$previous}, requested change: {$amount}");
            }

            $locked->update(['quantity' => $new]);
            $this->log($locked, $amount, $previous, null, null, $reason, $remarks);
            $this->checkLowStock($locked);
        });
    }

    private function lock(InventoryItem $item): InventoryItem
    {
        /** @var InventoryItem $locked */
        $locked = InventoryItem::whereKey($item->id)->lockForUpdate()->firstOrFail();

        return $locked;
    }

    private function log(InventoryItem $item, float $change, float $previous, ?float $unitCost, ?float $value, string $reason, ?string $remarks, ?Model $source = null, ?int $projectId = null): InventoryLog
    {
        return InventoryLog::create([
            'inventory_item_id' => $item->id,
            'warehouse_id' => $item->warehouse_id,
            'user_id' => Auth::id(),
            'change_amount' => $change,
            'previous_quantity' => $previous,
            'new_quantity' => self::roundQty($previous + $change),
            'unit_cost' => $unitCost !== null ? round($unitCost, self::COST_PRECISION) : null,
            'value' => $value,
            'reason' => $reason,
            'remarks' => $remarks,
            'project_id' => $projectId,
            'source_type' => $source ? $source::class : null,
            'source_id' => $source?->getKey(),
        ]);
    }

    /**
     * Check if an item is low on stock and trigger notification.
     */
    protected function checkLowStock(InventoryItem $item): void
    {
        $threshold = (float) config('inventory.low_stock_threshold', 5);

        if ($item->quantity <= $threshold) {
            // withAnyRole ignores missing role names; an unknown name must not abort the stock movement.
            $recipients = User::withAnyRole(['Administrator', 'InventoryManager']);

            if ($recipients->isNotEmpty()) {
                // Prevent duplicate alert spam: check if unread notification for this item already exists
                $alreadyNotified = DB::table('notifications')
                    ->whereNull('read_at')
                    ->where('data', 'like', '%"type":"inventory_low_stock"%')
                    ->where('data', 'like', '%"item_id":'.$item->id.'%')
                    ->exists();

                if (! $alreadyNotified) {
                    Notification::send($recipients, new LowStockNotification($item));
                }
            }
        }
    }

    private function num(float $v): string
    {
        return rtrim(rtrim(number_format($v, 3, '.', ','), '0'), '.');
    }
}
