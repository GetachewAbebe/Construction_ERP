<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Enums\LoanStatus;
use App\Http\Controllers\Controller;
use App\Models\Equipment;
use App\Models\InventoryItem;
use App\Models\InventoryLoan;
use Inertia\Inertia;
use Inertia\Response;

class InventoryDashboardController extends Controller
{
    /** At or below this quantity an item counts as low on stock. */
    private const LOW_STOCK = 5;

    public function __invoke(): Response
    {
        return Inertia::render('Dashboards/InventoryDashboard', [
            ...$this->stockLevels(),
            ...$this->fleet(),
            'openLoanCount' => InventoryLoan::whereIn('status', [LoanStatus::Pending->value, LoanStatus::Approved->value])->count(),
            'pendingLoanCount' => InventoryLoan::where('status', LoanStatus::Pending->value)->count(),
            'activeLoansList' => InventoryLoan::with(['item', 'employee.user', 'employee.department_rel'])
                ->whereIn('status', [LoanStatus::Pending->value, LoanStatus::Approved->value])
                ->latest('id')
                ->take(6)
                ->get(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function stockLevels(): array
    {
        $stable = InventoryItem::where('quantity', '>', self::LOW_STOCK)->count();
        $low = InventoryItem::where('quantity', '>', 0)->where('quantity', '<=', self::LOW_STOCK)->count();
        $zero = InventoryItem::where('quantity', '<=', 0)->count();
        $total = $stable + $low + $zero;

        return [
            'totalItems' => $total,
            'stableItemsCount' => $stable,
            'lowStockCount' => $low,
            'zeroStockCount' => $zero,
            'healthPercentage' => $total > 0 ? (int) round($stable / $total * 100) : 0,
            'topItems' => InventoryItem::where('quantity', '>', 0)->orderByDesc('quantity')->take(10)->get(),
            'recentAlerts' => InventoryItem::where('quantity', '>', 0)->where('quantity', '<=', self::LOW_STOCK)->orderBy('quantity')->take(5)->get(),
            'zeroStockItems' => InventoryItem::where('quantity', '<=', 0)->take(5)->get(),
        ];
    }

    /**
     * @return array<string, int>
     */
    private function fleet(): array
    {
        return [
            'fleetTotal' => Equipment::count(),
            'fleetOperational' => Equipment::whereIn('status', ['operational', 'active'])->count(),
            'fleetMaintenance' => Equipment::whereIn('status', ['maintenance', 'under_maintenance', 'in_service'])->count(),
            'fleetStandby' => Equipment::where('status', 'standby')->count(),
            'fleetServiceDue' => Equipment::whereNotNull('next_service_hours')
                ->whereRaw('operating_hours >= (next_service_hours - 25)')
                ->count(),
        ];
    }
}
