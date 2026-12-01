<?php

declare(strict_types=1);

namespace App\Http\Controllers\Inventory;

use App\Http\Controllers\Controller;
use App\Models\InventoryItem;
use App\Models\Warehouse;
use App\Services\Ledger\LedgerReports;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Stock on hand at moving-average cost, reconciled to the inventory account in the ledger.
 */
class InventoryValuationController extends Controller
{
    public function __invoke(LedgerReports $reports): Response
    {
        $items = InventoryItem::with(['loans' => fn ($q) => $q->where('status', 'approved')])
            ->orderBy('name')
            ->get(['id', 'item_no', 'name', 'unit_of_measurement', 'quantity', 'unit_cost', 'warehouse_id']);

        $byWarehouse = [];
        $totalCents = 0;
        $uncosted = 0;
        foreach ($items as $item) {
            $owned = round((float) $item->quantity + (float) $item->loans->sum('quantity'), 3);
            if ($owned <= 0) {
                continue;
            }
            $valueCents = (int) round($owned * (float) $item->unit_cost * 100);
            $totalCents += $valueCents;
            if ((float) $item->unit_cost <= 0) {
                $uncosted++;
            }

            $byWarehouse[$item->warehouse_id ?? 0][] = [
                'id' => $item->id,
                'item_no' => $item->item_no,
                'name' => $item->name,
                'unit' => $item->unit_of_measurement,
                'on_hand' => (float) $item->quantity,
                'on_loan' => round($owned - (float) $item->quantity, 3),
                'unit_cost' => (float) $item->unit_cost,
                'value' => $valueCents / 100,
            ];
        }

        $warehouses = Warehouse::orderBy('name')->get(['id', 'code', 'name'])->keyBy('id');
        $groups = [];
        foreach ($byWarehouse as $warehouseId => $rows) {
            $groups[] = [
                'warehouse' => $warehouses->get($warehouseId)?->only(['id', 'code', 'name']) ?? ['id' => 0, 'code' => '—', 'name' => 'Unassigned'],
                'rows' => $rows,
                'value' => array_sum(array_column($rows, 'value')),
            ];
        }
        usort($groups, fn ($a, $b) => strcmp($a['warehouse']['name'], $b['warehouse']['name']));

        $glBalance = $reports->accountBalance('inventory');

        return Inertia::render('Inventory/Valuation', [
            'groups' => $groups,
            'totalValue' => $totalCents / 100,
            'ledgerBalance' => $glBalance,
            'difference' => round($totalCents / 100 - $glBalance, 2),
            'uncostedCount' => $uncosted,
        ]);
    }
}
