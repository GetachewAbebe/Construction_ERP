<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Enums\ProjectStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreProjectRequest;
use App\Http\Requests\Projects\UpdateProjectRequest;
use App\Models\ClientPaymentCertificate;
use App\Models\Expense;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class ProjectController extends Controller
{
    public function index(Request $request): InertiaResponse
    {
        $status = $request->input('status');
        $search = $request->input('q');

        $projects = Project::query()
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($search, function ($q) use ($search) {
                $q->where(function ($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('location', 'like', "%{$search}%");
                });
            })
            ->withCount('expenses')
            // Production Aggregation Upgrade: Dynamically tracks how much budget has already been exhausted
            ->withSum(['expenses as total_approved_spending' => function ($query) {
                $query->where('status', 'approved');
            }], 'amount')
            ->latest()
            ->paginate(10);

        $totalBudget = (float) Project::sum('budget');
        $totalApprovedSpending = (float) Expense::where('status', 'approved')->sum('amount');
        $activeProjectsCount = Project::where('status', ProjectStatus::InProgress)->count();
        $completedProjectsCount = Project::where('status', ProjectStatus::Completed)->count();
        $totalProjectsCount = Project::count();

        // Top projects by budget for Donut chart
        $budgetDistribution = Project::query()
            ->whereNotNull('budget')
            ->where('budget', '>', 0)
            ->orderByDesc('budget')
            ->limit(6)
            ->toBase()
            ->get(['name as category', 'budget as total'])
            ->map(fn ($p) => [
                'category' => $p->category,
                'total' => (float) $p->total,
            ]);

        $totalCertified = (float) (ClientPaymentCertificate::whereIn('status', ['certified', 'partially_paid', 'paid'])->sum('total_certified_amount'));

        $stats = [
            'total_budget' => $totalBudget,
            'total_approved_spending' => $totalApprovedSpending,
            'burn_rate_pct' => $totalBudget > 0 ? round(($totalApprovedSpending / $totalBudget) * 100, 1) : 0,
            'active_projects' => $activeProjectsCount,
            'completed_projects' => $completedProjectsCount,
            'total_projects' => $totalProjectsCount,
            'total_certified' => $totalCertified,
        ];

        return Inertia::render('Finance/Projects/Index', [
            'statuses' => ProjectStatus::options(),
            'projects' => $projects,
            'stats' => $stats,
            'budgetDistribution' => $budgetDistribution,
            'status' => $status ?? '',
            'q' => $search ?? '',
        ]);
    }

    public function create(): InertiaResponse
    {
        return Inertia::render('Finance/Projects/Create', ['statuses' => ProjectStatus::options()]);
    }

    public function store(StoreProjectRequest $request): RedirectResponse
    {
        $data = $request->validated();

        $project = Project::create($data);

        return redirect()->route('finance.projects.index')
            ->with('success', "Project site '{$project->name}' has been successfully added to registry.");
    }

    public function show(Project $project): InertiaResponse
    {
        // Chunk-load relations cleanly for detailed reporting views
        $project->load([
            'expenses.user',
            'milestones.creator',
            'documents.uploader',
            'documents.approver',
            'documents.milestone',
        ]);

        $project->append([
            'physical_progress_percentage',
            'milestone_summary',
        ]);

        return Inertia::render('Finance/Projects/Show', ['project' => $project, 'statusLabels' => ProjectStatus::labels()]);
    }

    public function edit(Project $project): InertiaResponse
    {
        return Inertia::render('Finance/Projects/Edit', ['project' => $project, 'statuses' => ProjectStatus::options()]);
    }

    public function update(UpdateProjectRequest $request, Project $project): RedirectResponse
    {
        $data = $request->validated();

        // After the baseline is locked, budget and contract value change only through change orders.
        if ($project->isBudgetLocked()) {
            foreach (['budget', 'contract_value'] as $field) {
                if (array_key_exists($field, $data) && abs((float) $data[$field] - (float) $project->{$field}) > 0.001) {
                    return back()->withInput()->with('error', 'The budget baseline is locked. Use a change order to change the budget or contract value.');
                }
                unset($data[$field]);
            }
        }

        $project->update($data);

        return redirect()->route('finance.projects.index')
            ->with('success', "Project details for '{$project->name}' have been successfully updated.");
    }

    public function destroy(Project $project): RedirectResponse
    {
        $name = $project->name;
        $project->delete();

        return redirect()->route('finance.projects.index')
            ->with('success', "Project '{$name}' has been removed from registry.");
    }
}
