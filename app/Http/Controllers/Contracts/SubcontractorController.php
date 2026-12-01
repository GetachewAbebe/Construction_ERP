<?php

declare(strict_types=1);

namespace App\Http\Controllers\Contracts;

use App\Enums\SubcontractorCertificateStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Contracts\StoreSubcontractorCertificateRequest;
use App\Http\Requests\Contracts\StoreSubcontractorRequest;
use App\Http\Requests\RejectRequest;
use App\Models\Project;
use App\Models\ProjectCostCode;
use App\Models\Subcontractor;
use App\Models\SubcontractorCertificate;
use App\Services\Approvals\ApprovalException;
use App\Services\DocumentNumbers;
use App\Services\Ledger\Postings\SubcontractPostings;
use App\Services\Projects\ContractSettlementService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SubcontractorController extends Controller
{
    public function __construct(private readonly SubcontractPostings $subcontractPostings, private readonly ContractSettlementService $settlement) {}

    public function index(Request $request): Response
    {
        $query = Subcontractor::with(['project', 'certificates']);

        if ($request->filled('q')) {
            $q = $request->q;
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'like', "%{$q}%")
                    ->orWhere('trade', 'like', "%{$q}%")
                    ->orWhere('contract_number', 'like', "%{$q}%");
            });
        }

        if ($request->filled('project_id')) {
            $query->where('project_id', $request->project_id);
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $subcontractors = $query->latest()->paginate(12)->withQueryString();
        $subcontractors->getCollection()->each(function (Subcontractor $sub) {
            $sub->append(['total_certified', 'total_retained', 'remaining_balance']);
            $sub->setAttribute('retention_held', $this->settlement->subcontractorRetentionHeld($sub));
            $sub->certificates->each(fn (SubcontractorCertificate $certificate) => $certificate->setAttribute('can', [
                'approve' => Gate::allows('approve', $certificate),
                'reject' => Gate::allows('reject', $certificate),
            ]));
        });
        $projects = Project::orderBy('name')->get(['id', 'name']);

        $totals = [
            'total_subcontractors' => Subcontractor::count(),
            'total_contract_sum' => (float) Subcontractor::sum('contract_sum'),
            'total_certified_gross' => (float) SubcontractorCertificate::whereIn('status', ['approved', 'paid'])->sum('gross_amount'),
            'total_retention_held' => (float) SubcontractorCertificate::whereIn('status', ['approved', 'paid'])->sum('retention_amount'),
            'total_net_disbursed' => (float) SubcontractorCertificate::whereIn('status', ['approved', 'paid'])->sum('net_payable'),
        ];

        return Inertia::render('Contracts/Subcontractors/Index', [
            'subcontractors' => $subcontractors,
            'projects' => $projects,
            'totals' => $totals,
            'filters' => $request->only(['q', 'project_id', 'status']),
            'costCodes' => ProjectCostCode::options(),
            'canPay' => Gate::allows('pay', SubcontractorCertificate::class),
        ]);
    }

    public function store(StoreSubcontractorRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        if (empty($validated['contract_number'])) {
            $validated['contract_number'] = DocumentNumbers::next('subcontractors', 'contract_number', 'SUB-'.date('Y').'-');
        }

        Subcontractor::create($validated);

        return redirect()->route('contracts.subcontractors.index')
            ->with('success', 'Subcontractor trade contract registered successfully.');
    }

    public function storeCertificate(StoreSubcontractorCertificateRequest $request, Subcontractor $subcontractor): RedirectResponse
    {
        $validated = $request->validated();

        $gross = (float) $validated['gross_amount'];
        $retentionPercent = isset($validated['retention_percent']) && $validated['retention_percent'] !== ''
            ? (float) $validated['retention_percent']
            : 5.00;

        $retentionAmount = round($gross * ($retentionPercent / 100), 2);
        $netPayable = max(0.0, $gross - $retentionAmount);

        $certNumber = DocumentNumbers::next('subcontractor_certificates', 'certificate_number', 'IPC-'.$subcontractor->id.'-', 3);

        SubcontractorCertificate::create([
            'subcontractor_id' => $subcontractor->id,
            'project_id' => $subcontractor->project_id,
            'submitted_by' => Auth::id(),
            'certificate_number' => $certNumber,
            'period_start' => $validated['period_start'],
            'period_end' => $validated['period_end'],
            'work_description' => $validated['work_description'],
            'gross_amount' => $gross,
            'retention_percent' => $retentionPercent,
            'retention_amount' => $retentionAmount,
            'net_payable' => $netPayable,
            'status' => SubcontractorCertificateStatus::Pending,
        ]);

        return redirect()->route('contracts.subcontractors.index')
            ->with('success', "Payment certificate #{$certNumber} submitted for approval (net ETB ".number_format($netPayable, 2).', retention ETB '.number_format($retentionAmount, 2).').');
    }

    /**
     * Approve a submitted certificate: the cost and payable are posted to the ledger.
     */
    public function approveCertificate(SubcontractorCertificate $certificate): RedirectResponse
    {
        DB::transaction(function () use ($certificate) {
            /** @var SubcontractorCertificate $locked */
            $locked = SubcontractorCertificate::whereKey($certificate->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== SubcontractorCertificateStatus::Pending) {
                throw new ApprovalException("Certificate #{$locked->certificate_number} is {$locked->status->label()} and is not awaiting approval.");
            }

            Gate::authorize('approve', $locked);

            $locked->update([
                'status' => SubcontractorCertificateStatus::Approved,
                'approved_by' => Auth::id(),
                'approved_at' => now(),
            ]);

            $this->subcontractPostings->subcontractorCertificateApproved($locked);
        });

        return back()->with('success', "Certificate #{$certificate->certificate_number} approved and posted to the ledger.");
    }

    public function rejectCertificate(RejectRequest $request, SubcontractorCertificate $certificate): RedirectResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($certificate, $validated) {
            /** @var SubcontractorCertificate $locked */
            $locked = SubcontractorCertificate::whereKey($certificate->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== SubcontractorCertificateStatus::Pending) {
                throw new ApprovalException("Certificate #{$locked->certificate_number} is {$locked->status->label()} and is not awaiting approval.");
            }

            Gate::authorize('reject', $locked);

            $locked->update([
                'status' => SubcontractorCertificateStatus::Rejected,
                'rejection_reason' => $validated['rejection_reason'],
            ]);
        });

        return back()->with('success', "Certificate #{$certificate->certificate_number} rejected.");
    }
}
