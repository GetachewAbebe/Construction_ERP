<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreChangeOrderRequest;
use App\Http\Requests\Projects\StoreCostCodeRequest;
use App\Http\Requests\Projects\UpdateCostCodeRequest;
use App\Http\Requests\RejectRequest;
use App\Models\ChangeOrder;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\User;
use App\Services\Projects\CostControlService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class ProjectCostControlController extends Controller
{
    public function __construct(private readonly CostControlService $costControl) {}

    public function show(Project $project): Response
    {
        return Inertia::render('Finance/Projects/CostControl', [
            'project' => $project->only(['id', 'name', 'status', 'contract_value', 'budget_locked_at']),
            'report' => $this->costControl->report($project),
            'costCodes' => $project->costCodes()->get(),
            'changeOrders' => $project->changeOrders()
                ->with(['lines.costCode:id,code,name', 'submitter:id,first_name,last_name', 'approver:id,first_name,last_name'])
                ->latest('id')->get()
                ->each(fn (ChangeOrder $order) => $order->setAttribute('can', [
                    'approve' => Gate::allows('approve', $order),
                    'reject' => Gate::allows('reject', $order),
                ])),
            'categories' => ProjectCostCode::CATEGORIES,
            'reasons' => ChangeOrder::REASONS,
        ]);
    }

    public function storeCostCode(StoreCostCodeRequest $request, Project $project): RedirectResponse
    {
        $validated = $request->payload();

        $this->costControl->addCostCode($project, $validated);

        return back()->with('success', "Cost code {$validated['code']} added.");
    }

    public function updateCostCode(UpdateCostCodeRequest $request, Project $project, ProjectCostCode $costCode): RedirectResponse
    {
        $validated = $request->payload();

        $this->costControl->updateCostCode($costCode, $validated);

        return back()->with('success', "Cost code {$costCode->code} updated.");
    }

    public function destroyCostCode(Project $project, ProjectCostCode $costCode): RedirectResponse
    {
        $this->costControl->deleteCostCode($costCode);

        return back()->with('success', "Cost code {$costCode->code} deleted.");
    }

    public function lockBaseline(Project $project): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $this->costControl->lockBaseline($project, $user);

        return back()->with('success', 'Budget baseline locked. Budgets now change only through approved change orders.');
    }

    public function storeChangeOrder(StoreChangeOrderRequest $request, Project $project): RedirectResponse
    {
        $validated = $request->payload();

        /** @var User $user */
        $user = Auth::user();
        $co = $this->costControl->submitChangeOrder($project, $validated, $user);

        return back()->with('success', "Change order {$co->change_order_no} submitted for approval.");
    }

    public function approveChangeOrder(Project $project, ChangeOrder $changeOrder): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $this->costControl->approveChangeOrder($changeOrder, $user);

        return back()->with('success', "Change order {$changeOrder->change_order_no} approved; budget and contract value updated.");
    }

    public function rejectChangeOrder(RejectRequest $request, Project $project, ChangeOrder $changeOrder): RedirectResponse
    {
        $validated = $request->validated();
        /** @var User $user */
        $user = Auth::user();
        $this->costControl->rejectChangeOrder($changeOrder, $user, $validated['rejection_reason']);

        return back()->with('success', "Change order {$changeOrder->change_order_no} rejected.");
    }
}
