<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\InventoryItem;
use App\Models\InventoryLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class InventoryService
{
    /**
     * Record a manual change to an inventory item's quantity.
     */
    public function adjustQuantity(InventoryItem $item, int $newQuantity, string $reason, ?string $remarks = null): void
    {
        if ($newQuantity < 0) {
            throw new \InvalidArgumentException('Quantity cannot be negative.');
        }

        DB::transaction(function () use ($item, $newQuantity, $reason, $remarks) {
            /** @var InventoryItem $lockedItem */
            $lockedItem = InventoryItem::where('id', $item->id)->lockForUpdate()->firstOrFail();
            $previousQuantity = $lockedItem->quantity;
            $changeAmount = $newQuantity - $previousQuantity;

            if ($changeAmount === 0) {
                $lockedItem->update(['quantity' => $newQuantity]);

                return;
            }

            $lockedItem->update(['quantity' => $newQuantity]);

            InventoryLog::create([
                'inventory_item_id' => $lockedItem->id,
                'user_id' => Auth::id(),
                'change_amount' => $changeAmount,
                'previous_quantity' => $previousQuantity,
                'new_quantity' => $newQuantity,
                'reason' => $reason,
                'remarks' => $remarks,
            ]);

            $this->checkLowStock($lockedItem);
        });
    }

    /**
     * Specifically for loans where quantity decreases.
     */
    public function logLoanChange(InventoryItem $item, int $amount, string $reason, ?string $remarks = null): void
    {
        DB::transaction(function () use ($item, $amount, $reason, $remarks) {
            /** @var InventoryItem $lockedItem */
            $lockedItem = InventoryItem::where('id', $item->id)->lockForUpdate()->firstOrFail();
            $previousQuantity = $lockedItem->quantity;
            $newQuantity = $previousQuantity + $amount; // $amount should be negative for deductions

            if ($newQuantity < 0) {
                throw new \InvalidArgumentException("Cannot reduce stock below zero for {$lockedItem->name}. Available: {$previousQuantity}, requested change: {$amount}");
            }

            $lockedItem->update(['quantity' => $newQuantity]);

            InventoryLog::create([
                'inventory_item_id' => $lockedItem->id,
                'user_id' => Auth::id(),
                'change_amount' => $amount,
                'previous_quantity' => $previousQuantity,
                'new_quantity' => $newQuantity,
                'reason' => $reason,
                'remarks' => $remarks,
            ]);

            $this->checkLowStock($lockedItem);
        });
    }

    /**
     * Check if an item is low on stock and trigger notification.
     */
    protected function checkLowStock(InventoryItem $item): void
    {
        $threshold = (int) config('inventory.low_stock_threshold', 5);

        if ($item->quantity <= $threshold) {
            $recipients = \App\Models\User::role(['Administrator', 'InventoryManager'])->get();

            if ($recipients->isNotEmpty()) {
                // Prevent duplicate alert spam: check if unread notification for this item already exists
                $alreadyNotified = DB::table('notifications')
                    ->whereNull('read_at')
                    ->where('data', 'like', '%"type":"inventory_low_stock"%')
                    ->where('data', 'like', '%"item_id":'.$item->id.'%')
                    ->exists();

                if (! $alreadyNotified) {
                    \Illuminate\Support\Facades\Notification::send($recipients, new \App\Notifications\LowStockNotification($item));
                }
            }
        }
    }
}
