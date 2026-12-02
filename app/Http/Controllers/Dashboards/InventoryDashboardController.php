<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Enums\LoanStatus;
use App\Http\Controllers\Controller;
use App\Models\InventoryLoan;
use App\Models\User;
use App\Services\Approvals\ApprovalQueue;
use App\Services\Dashboards\CompanyOverview;
use App\Services\Dashboards\InventoryOverview;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InventoryDashboardController extends Controller
{
    public function __invoke(Request $request, InventoryOverview $inventory, CompanyOverview $company, ApprovalQueue $queue): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('Dashboards/InventoryDashboard', [
            'stock' => $inventory->stock(),
            'procurement' => $inventory->procurement(),
            'fleet' => $inventory->fleet(),
            'reorder' => $inventory->reorderList(),
            'deliveries' => $inventory->expectedDeliveries(),
            'approvals' => $queue->for($user),
            'attention' => $company->attention('inventory'),
            'activeLoansList' => InventoryLoan::with(['item', 'employee.user', 'employee.department_rel'])
                ->whereIn('status', [LoanStatus::Pending->value, LoanStatus::Approved->value])
                ->latest('id')
                ->take(6)
                ->get(),
        ]);
    }
}
