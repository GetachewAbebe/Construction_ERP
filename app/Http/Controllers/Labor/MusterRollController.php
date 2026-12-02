<?php

declare(strict_types=1);

namespace App\Http\Controllers\Labor;

use App\Enums\MusterRollStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Labor\PayMusterRollRequest;
use App\Http\Requests\Labor\StoreMusterRollRequest;
use App\Models\CasualLaborer;
use App\Models\Employee;
use App\Models\MusterRoll;
use App\Models\Project;
use App\Models\User;
use App\Services\Labor\MusterRollService;
use App\Services\QrCodeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class MusterRollController extends Controller
{
    public function __construct(private readonly MusterRollService $musterRolls) {}

    public function index(Request $request): Response
    {
        $query = MusterRoll::query()
            ->with([
                'project:id,name',
                'supervisor:id,first_name,middle_name,last_name,email',
                'approvedBy:id,first_name,middle_name,last_name,email',
                'paidBy:id,first_name,middle_name,last_name,email',
                'expense:id,reference_no,amount',
            ]);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('muster_roll_no', 'ILIKE', "%{$search}%")
                    ->orWhere('title', 'ILIKE', "%{$search}%")
                    ->orWhereHas('project', function ($pq) use ($search) {
                        $pq->where('name', 'ILIKE', "%{$search}%");
                    });
            });
        }

        if ($projectId = $request->input('project_id')) {
            $query->where('project_id', $projectId);
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        if ($fromDate = $request->input('from_date')) {
            $query->whereDate('date', '>=', $fromDate);
        }

        if ($toDate = $request->input('to_date')) {
            $query->whereDate('date', '<=', $toDate);
        }

        $musterRolls = $query->orderByDesc('date')
            ->orderByDesc('id')
            ->paginate(15)
            ->withQueryString();

        $stats = [
            'total_disbursed' => (float) MusterRoll::where('status', MusterRollStatus::Paid)->sum('total_net_amount'),
            'pending_approval' => MusterRoll::whereIn('status', [MusterRollStatus::Draft, MusterRollStatus::Submitted])->count(),
            'paid_rolls' => MusterRoll::where('status', MusterRollStatus::Paid)->count(),
            'total_workers_active' => CasualLaborer::where('is_active', true)->count(),
            'permanent_staff_monthly_payroll' => (float) Employee::where('status', 'Active')->sum('salary'),
            'permanent_staff_count' => Employee::where('status', 'Active')->count(),
        ];

        // Labor cost allocation by project site for Donut Chart
        $projectLaborSpend = MusterRoll::query()
            ->where('muster_rolls.status', MusterRollStatus::Paid)
            ->join('projects', 'muster_rolls.project_id', '=', 'projects.id')
            ->select('projects.name as category', DB::raw('SUM(muster_rolls.total_net_amount) as total'))
            ->groupBy('projects.name')
            ->orderByDesc('total')
            ->limit(6)
            ->toBase()
            ->get()
            ->map(fn ($r) => [
                'category' => $r->category,
                'total' => (float) $r->total,
            ]);

        // Trade/craft skill breakdown for workforce allocation
        $tradeBreakdown = CasualLaborer::query()
            ->where('is_active', true)
            ->select('trade as category', DB::raw('count(*) as total'))
            ->groupBy('trade')
            ->orderByDesc('total')
            ->limit(6)
            ->toBase()
            ->get()
            ->map(fn ($r) => [
                'category' => $r->category ?: 'General Laborer',
                'total' => (int) $r->total,
            ]);

        return Inertia::render('Labor/MusterRolls/Index', [
            'musterRolls' => $musterRolls,
            'projects' => Project::select('id', 'name')->orderBy('name')->get(),
            'stats' => $stats,
            'projectLaborSpend' => $projectLaborSpend,
            'tradeBreakdown' => $tradeBreakdown,
            'filters' => $request->only(['search', 'project_id', 'status', 'from_date', 'to_date']),
        ]);
    }

    public function create(Request $request): Response
    {
        $selectedProjectId = $request->input('project_id') ? (int) $request->input('project_id') : null;

        $projects = Project::select('id', 'name', 'location')->orderBy('name')->get();
        $supervisors = User::all()->map(fn ($u) => [
            'id' => $u->id,
            'name' => $u->name ?: trim("{$u->first_name} {$u->last_name}"),
        ])->sortBy('name')->values();

        $activeWorkers = CasualLaborer::query()
            ->where('is_active', true)
            ->when($selectedProjectId, function ($q) use ($selectedProjectId) {
                $q->where(function ($sub) use ($selectedProjectId) {
                    $sub->where('project_id', $selectedProjectId)
                        ->orWhereNull('project_id');
                });
            })
            ->orderBy('first_name')
            ->get()
            ->map(function (CasualLaborer $w) {
                return [
                    'id' => $w->id,
                    'worker_code' => $w->worker_code,
                    'full_name' => $w->full_name,
                    'trade' => $w->trade,
                    'skill_level' => $w->skill_level,
                    'daily_wage_rate' => (float) $w->daily_wage_rate,
                    'overtime_hourly_rate' => (float) ($w->overtime_hourly_rate ?: round($w->daily_wage_rate / 8 * 1.25, 2)),
                    'project_id' => $w->project_id,
                ];
            });

        return Inertia::render('Labor/MusterRolls/Create', [
            'projects' => $projects,
            'supervisors' => $supervisors,
            'activeWorkers' => $activeWorkers,
            'selectedProjectId' => $selectedProjectId,
            'today' => now()->toDateString(),
        ]);
    }

    public function store(StoreMusterRollRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $musterRoll = $this->musterRolls->create($request->payload(), $user);

        return redirect()->route('labor.muster-rolls.show', $musterRoll->id)
            ->with('success', "Daily Muster Roll {$musterRoll->muster_roll_no} registered successfully.");
    }

    public function show(MusterRoll $musterRoll): Response
    {
        $musterRoll->load([
            'project:id,name,location,budget',
            'supervisor:id,first_name,middle_name,last_name,email',
            'approvedBy:id,first_name,middle_name,last_name,email',
            'paidBy:id,first_name,middle_name,last_name,email',
            'expense:id,reference_no,amount,category,status',
            'items.casualLaborer',
        ]);

        return Inertia::render('Labor/MusterRolls/Show', [
            'musterRoll' => $musterRoll,
            'canApprove' => $musterRoll->status === MusterRollStatus::Submitted && Gate::allows('approve', $musterRoll),
        ]);
    }

    public function approve(MusterRoll $musterRoll): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $this->musterRolls->approve($musterRoll, $user);

        return redirect()->back()->with('success', "Muster Roll {$musterRoll->muster_roll_no} approved. The wages are booked to the project as owed.");
    }

    public function recordPayout(PayMusterRollRequest $request, MusterRoll $musterRoll): RedirectResponse
    {
        /** @var User $user */
        $user = Auth::user();
        $expense = $this->musterRolls->pay($musterRoll, $request->payload(), $user);

        return redirect()->back()->with('success', "Wage payout recorded for {$expense->reference_no} (ETB {$musterRoll->total_net_amount}).");
    }

    public function destroy(MusterRoll $musterRoll): RedirectResponse
    {
        if (in_array($musterRoll->status, [MusterRollStatus::Approved, MusterRollStatus::Paid], true)) {
            return redirect()->back()->with('error', 'An approved muster roll is in the books as project cost and cannot be deleted.');
        }

        $musterRoll->delete();

        return redirect()->route('labor.muster-rolls.index')
            ->with('success', "Muster Roll {$musterRoll->muster_roll_no} deleted.");
    }

    public function print(MusterRoll $musterRoll, QrCodeService $qr): View
    {
        $musterRoll->load([
            'project',
            'supervisor',
            'approvedBy',
            'paidBy',
            'items.casualLaborer',
        ]);

        $verificationUrl = QrCodeService::verificationUrl('verify.muster-roll', $musterRoll->muster_roll_no);
        $qrCodeSvg = $qr->svg($verificationUrl, 120, '#0f172a');

        return view('prints.muster-roll', [
            'musterRoll' => $musterRoll,
            'qrCodeSvg' => $qrCodeSvg,
            'verificationUrl' => $verificationUrl,
        ]);
    }
}
