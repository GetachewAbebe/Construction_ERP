<?php

declare(strict_types=1);

namespace App\Http\Controllers\Dashboards;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Approvals\ApprovalQueue;
use App\Services\Dashboards\CompanyOverview;
use App\Services\Dashboards\FinanceOverview;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FinanceDashboardController extends Controller
{
    public function __invoke(Request $request, FinanceOverview $finance, CompanyOverview $company, ApprovalQueue $queue): Response
    {
        /** @var User $user */
        $user = $request->user();

        return Inertia::render('Dashboards/FinanceDashboard', [
            'position' => $finance->position(),
            'monthly' => $finance->monthlyResult(),
            'aging' => $finance->aging(),
            'projects' => $finance->workInProgress(),
            'approvals' => $queue->for($user),
            'attention' => $company->attention('finance'),
        ]);
    }
}
