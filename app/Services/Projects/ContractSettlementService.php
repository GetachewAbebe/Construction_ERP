<?php

declare(strict_types=1);

namespace App\Services\Projects;

use App\Enums\ClientCertificateStatus;
use App\Enums\SubcontractorCertificateStatus;
use App\Models\ClientAdvanceReceipt;
use App\Models\ClientPaymentCertificate;
use App\Models\ClientRetentionRelease;
use App\Models\Project;
use App\Models\Subcontractor;
use App\Models\SubcontractorCertificate;
use App\Models\SubcontractorPayment;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\Postings\ReceivablePostings;
use App\Services\Ledger\Postings\SubcontractPostings;
use DateTimeInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Settles contract balances: paying subcontractors (certificates and retention),
 * receiving client advances, and collecting retention released by clients.
 *
 * @phpstan-type ClientAdvanceData array{amount: float|int|string, receipt_date: string, payment_method: string, bank_name?: string|null, reference?: string|null, notes?: string|null}
 * @phpstan-type ClientRetentionData array{amount: float|int|string, release_date: string, payment_method: string, reference?: string|null, notes?: string|null}
 * @phpstan-type SubcontractorPaymentData array{amount: float|int|string, payment_date: string, payment_method: string, reference?: string|null, withholding_rate?: float|int|string|null}
 */
class ContractSettlementService
{
    public function __construct(private readonly ReceivablePostings $receivablePostings, private readonly SubcontractPostings $subcontractPostings) {}

    /**
     * @param  SubcontractorPaymentData  $data
     */
    public function payCertificate(SubcontractorCertificate $certificate, array $data, User $user): SubcontractorPayment
    {
        return DB::transaction(function () use ($certificate, $data, $user) {
            /** @var SubcontractorCertificate $cert */
            $cert = SubcontractorCertificate::whereKey($certificate->id)->lockForUpdate()->firstOrFail();
            if ($cert->status !== SubcontractorCertificateStatus::Approved) {
                throw new ApprovalException("Certificate #{$cert->certificate_number} is {$cert->status->label()}; only approved, unpaid certificates can be paid.");
            }

            $outstanding = round((float) $cert->net_payable - (float) $cert->amount_paid, 2);
            $amount = $this->validAmount($data['amount'], $outstanding, 'amount');
            $payment = $this->createPayment($cert->subcontractor_id, $cert->id, SubcontractorPayment::TYPE_CERTIFICATE, $amount, $data, $user);

            $paid = round((float) $cert->amount_paid + $amount, 2);
            $cert->update([
                'amount_paid' => $paid,
                'status' => Ledger::toCents($paid) >= Ledger::toCents($cert->net_payable) ? 'paid' : $cert->status,
            ]);

            return $payment;
        });
    }

    /**
     * @param  SubcontractorPaymentData  $data
     */
    public function releaseSubcontractorRetention(Subcontractor $subcontractor, array $data, User $user): SubcontractorPayment
    {
        return DB::transaction(function () use ($subcontractor, $data, $user) {
            Subcontractor::whereKey($subcontractor->id)->lockForUpdate()->firstOrFail();
            $amount = $this->validAmount($data['amount'], $this->subcontractorRetentionHeld($subcontractor), 'amount');

            return $this->createPayment($subcontractor->id, null, SubcontractorPayment::TYPE_RETENTION, $amount, $data, $user);
        });
    }

    public function subcontractorRetentionHeld(Subcontractor $subcontractor): float
    {
        $held = (float) SubcontractorCertificate::where('subcontractor_id', $subcontractor->id)->whereIn('status', ['approved', 'paid'])->sum('retention_amount');
        $released = (float) SubcontractorPayment::where('subcontractor_id', $subcontractor->id)->where('type', SubcontractorPayment::TYPE_RETENTION)->sum('gross_amount');

        return round($held - $released, 2);
    }

    /**
     * @param  ClientAdvanceData  $data
     */
    public function receiveClientAdvance(Project $project, array $data, User $user): ClientAdvanceReceipt
    {
        return DB::transaction(function () use ($project, $data, $user) {
            $receipt = ClientAdvanceReceipt::create([
                'receipt_no' => ClientAdvanceReceipt::nextNumber(),
                'project_id' => $project->id,
                'receipt_date' => $data['receipt_date'],
                'amount' => round((float) $data['amount'], 2),
                'payment_method' => $data['payment_method'],
                'bank_name' => $data['bank_name'] ?? null,
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'received_by' => $user->id,
            ]);
            $this->receivablePostings->clientAdvanceReceived($receipt);

            return $receipt;
        });
    }

    /**
     * @param  ClientRetentionData  $data
     */
    public function releaseClientRetention(Project $project, array $data, User $user): ClientRetentionRelease
    {
        return DB::transaction(function () use ($project, $data, $user) {
            Project::whereKey($project->id)->lockForUpdate()->firstOrFail();
            $amount = $this->validAmount($data['amount'], $this->clientRetentionHeld($project), 'amount');

            $release = ClientRetentionRelease::create([
                'release_no' => ClientRetentionRelease::nextNumber(),
                'project_id' => $project->id,
                'release_date' => $data['release_date'],
                'amount' => $amount,
                'payment_method' => $data['payment_method'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'received_by' => $user->id,
            ]);
            $this->receivablePostings->clientRetentionReleased($release);

            return $release;
        });
    }

    public function clientRetentionHeld(Project $project): float
    {
        $held = (float) ClientPaymentCertificate::where('project_id', $project->id)->whereIn('status', ['certified', 'partially_paid', 'paid'])->sum('retention_deduction');
        $released = (float) ClientRetentionRelease::where('project_id', $project->id)->sum('amount');

        return round($held - $released, 2);
    }

    /**
     * Advance received but not yet recovered through certificates.
     */
    public function clientAdvanceOutstanding(Project $project): float
    {
        $received = (float) ClientAdvanceReceipt::where('project_id', $project->id)->sum('amount');
        $recovered = (float) ClientPaymentCertificate::where('project_id', $project->id)->whereIn('status', ['certified', 'partially_paid', 'paid'])->sum('advance_deduction');

        return round($received - $recovered, 2);
    }

    /**
     * Client receivables per project: certified amounts due by age, retention held, advance outstanding.
     *
     * @return array{rows: list<array<string, mixed>>, totals: array<string, float>}
     */
    public function receivablesAging(DateTimeInterface|string|null $asOf = null): array
    {
        $date = Carbon::parse($asOf ?? now())->startOfDay();
        $buckets = ['current', 'd1_30', 'd31_60', 'd61_90', 'd90_plus'];
        $rows = [];

        $open = ClientPaymentCertificate::whereIn('status', ClientCertificateStatus::payable())->get();
        // Retention held and advance outstanding for every project at once (see clientRetentionHeld / clientAdvanceOutstanding).
        $certified = ClientPaymentCertificate::whereIn('status', ['certified', 'partially_paid', 'paid'])->groupBy('project_id')
            ->selectRaw('project_id, SUM(retention_deduction) AS retention, SUM(advance_deduction) AS advance')->get()->keyBy('project_id');
        $released = ClientRetentionRelease::groupBy('project_id')->selectRaw('project_id, SUM(amount) AS total')->pluck('total', 'project_id');
        $advances = ClientAdvanceReceipt::groupBy('project_id')->selectRaw('project_id, SUM(amount) AS total')->pluck('total', 'project_id');

        foreach (Project::orderBy('name')->get() as $project) {
            $row = ['project_id' => $project->id, 'project' => $project->name] + array_fill_keys([...$buckets, 'total'], 0.0);

            foreach ($open->where('project_id', $project->id) as $ipc) {
                $due = $ipc->payment_due_date ? Carbon::parse($ipc->payment_due_date) : Carbon::parse($ipc->certification_date ?? $ipc->submission_date)->addDays(30);
                $days = (int) $due->startOfDay()->diffInDays($date, false);
                $bucket = match (true) {
                    $days <= 0 => 'current',
                    $days <= 30 => 'd1_30',
                    $days <= 60 => 'd31_60',
                    $days <= 90 => 'd61_90',
                    default => 'd90_plus',
                };
                $row[$bucket] = round($row[$bucket] + (float) $ipc->balance_due, 2);
                $row['total'] = round($row['total'] + (float) $ipc->balance_due, 2);
            }

            $row['retention_held'] = round((float) ($certified[$project->id]->retention ?? 0) - (float) ($released[$project->id] ?? 0), 2);
            $row['advance_outstanding'] = round((float) ($advances[$project->id] ?? 0) - (float) ($certified[$project->id]->advance ?? 0), 2);

            if ($row['total'] != 0.0 || $row['retention_held'] != 0.0 || $row['advance_outstanding'] != 0.0) {
                $rows[] = $row;
            }
        }

        $totals = [];
        foreach ([...$buckets, 'total', 'retention_held', 'advance_outstanding'] as $k) {
            $totals[$k] = round(array_sum(array_column($rows, $k)), 2);
        }

        return ['rows' => $rows, 'totals' => $totals];
    }

    /**
     * @param  array{payment_date: string, payment_method: string, reference?: string|null, withholding_rate?: float|int|string|null}  $data
     */
    private function createPayment(int $subcontractorId, ?int $certificateId, string $type, float $amount, array $data, User $user): SubcontractorPayment
    {
        // Withholding on services: 2% by default when the payment reaches the threshold.
        $rate = isset($data['withholding_rate']) && $data['withholding_rate'] !== ''
            ? (float) $data['withholding_rate']
            : ($amount >= (float) config('payables.services_withholding_threshold', 3000) ? (float) config('payables.withholding_rate', 2) : 0.0);
        $wht = round($amount * $rate / 100, 2);

        $payment = SubcontractorPayment::create([
            'payment_no' => SubcontractorPayment::nextNumber(),
            'subcontractor_id' => $subcontractorId,
            'subcontractor_certificate_id' => $certificateId,
            'type' => $type,
            'payment_date' => $data['payment_date'],
            'gross_amount' => $amount,
            'withholding_rate' => $rate,
            'withholding_amount' => $wht,
            'net_paid' => round($amount - $wht, 2),
            'payment_method' => $data['payment_method'],
            'reference' => $data['reference'] ?? null,
            'paid_by' => $user->id,
        ]);
        $this->subcontractPostings->subcontractorPaid($payment);

        return $payment;
    }

    private function validAmount(float|int|string $amount, float $max, string $field): float
    {
        $value = round((float) $amount, 2);
        if ($value <= 0 || Ledger::toCents($value) > Ledger::toCents($max)) {
            throw ValidationException::withMessages([$field => 'Amount must be between 0.01 and the outstanding balance of '.number_format(max($max, 0), 2).'.']);
        }

        return $value;
    }
}
