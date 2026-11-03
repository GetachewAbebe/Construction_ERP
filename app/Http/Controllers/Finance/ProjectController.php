<?php

declare(strict_types=1);

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreProjectRequest;
use App\Http\Requests\Projects\UpdateProjectRequest;
use App\Models\ClientPaymentCertificate;
use App\Models\Expense;
use App\Models\Project;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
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
        $activeProjectsCount = Project::whereIn('status', ['active', 'In Progress', 'operational'])->count();
        $completedProjectsCount = Project::where('status', 'completed')->count();
        $totalProjectsCount = Project::count();

        // Top projects by budget for Donut chart
        $budgetDistribution = Project::query()
            ->whereNotNull('budget')
            ->where('budget', '>', 0)
            ->orderByDesc('budget')
            ->limit(6)
            ->get(['name as category', 'budget as total'])
            ->map(fn ($p) => [
                'category' => $p->category,
                'total' => (float) $p->total,
            ]);

        // Status breakdown
        $statusBreakdown = Project::query()
            ->select('status as category', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->get()
            ->map(fn ($s) => [
                'category' => ucfirst($s->category ?: 'Draft'),
                'total' => (int) $s->total,
            ]);

        $totalCertified = (float) (ClientPaymentCertificate::whereIn('status', ['certified', 'partially_paid', 'paid'])->sum('total_certified_amount') ?? 0);

        $stats = [
            'total_budget' => $totalBudget,
            'total_approved_spending' => $totalApprovedSpending,
            'burn_rate_pct' => $totalBudget > 0 ? round(($totalApprovedSpending / $totalBudget) * 100, 1) : 0,
            'active_projects' => $activeProjectsCount,
            'completed_projects' => $completedProjectsCount,
            'total_projects' => $totalProjectsCount,
            'total_certified' => $totalCertified,
        ];

        return \Inertia\Inertia::render('Finance/Projects/Index', [
            'projects' => $projects,
            'stats' => $stats,
            'budgetDistribution' => $budgetDistribution,
            'statusBreakdown' => $statusBreakdown,
            'status' => $status ?? '',
            'q' => $search ?? '',
        ]);
    }

    public function create(): InertiaResponse
    {
        return Inertia::render('Finance/Projects/Create');
    }

    public function store(StoreProjectRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            $project = Project::create($data);

            return redirect()->route('finance.projects.index')
                ->with('success', "Project site '{$project->name}' has been successfully added to registry.");
        } catch (\Exception $e) {
            Log::error('Project creation failed: '.$e->getMessage());

            return back()->withInput()->with('error', 'Error: Failed to initialize project site. Please check input values.');
        }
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

        return Inertia::render('Finance/Projects/Show', compact('project'));
    }

    public function edit(Project $project): InertiaResponse
    {
        return Inertia::render('Finance/Projects/Edit', compact('project'));
    }

    public function update(UpdateProjectRequest $request, Project $project): RedirectResponse
    {
        $data = $request->validated();

        try {
            $project->update($data);

            return redirect()->route('finance.projects.index')
                ->with('success', "Project details for '{$project->name}' have been successfully updated.");
        } catch (\Exception $e) {
            Log::error('Project update failed: '.$e->getMessage());

            return back()->withInput()->with('error', 'Critical Error: Failed to update project configuration.');
        }
    }

    public function destroy(Project $project): RedirectResponse
    {
        try {
            $name = $project->name;
            $project->delete();

            return redirect()->route('finance.projects.index')
                ->with('success', "Project '{$name}' has been removed from registry.");
        } catch (\Exception $e) {
            Log::error('Project deletion failed: '.$e->getMessage());

            return back()->with('error', 'Critical Error: Failed to execute project archival sequence.');
        }
    }
}
