<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Enums\MusterRollStatus;
use App\Models\ClientPaymentCertificate;
use App\Models\ClientPaymentReceipt;
use App\Models\Expense;
use App\Models\GoodsReceivingNote;
use App\Models\JournalEntry;
use App\Models\MusterRoll;
use App\Models\SubcontractorCertificate;
use App\Models\SubcontractorPayment;
use App\Services\Labor\MusterRollService;
use App\Services\Ledger\LedgerException;
use App\Services\Ledger\Postings\ExpensePostings;
use App\Services\Ledger\Postings\PayablePostings;
use App\Services\Ledger\Postings\Posting;
use App\Services\Ledger\Postings\ReceivablePostings;
use App\Services\Ledger\Postings\SubcontractPostings;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use LogicException;

/**
 * Posts journal entries for documents that were approved / received / certified
 * before the general ledger existed. Safe to re-run: already-posted documents are skipped.
 */
class LedgerBackfill extends Command
{
    protected $signature = 'ledger:backfill {--dry-run : List what would be posted without writing anything}';

    protected $description = 'Post historical expenses, goods receipts, client IPCs/receipts, subcontractor certificates and approved wages to the general ledger';

    public function __construct(
        private readonly ExpensePostings $expenses,
        private readonly PayablePostings $payables,
        private readonly ReceivablePostings $receivables,
        private readonly SubcontractPostings $subcontracts,
        private readonly MusterRollService $musterRolls,
    ) {
        parent::__construct();
    }

    public function handle(): int
    {
        $dryRun = (bool) $this->option('dry-run');

        /** @var list<array{0: string, 1: Builder<covariant Model>, 2: string}> $sources */
        $sources = [
            ['Expenses', Expense::query()->where('status', 'approved'), Posting::EVENT_APPROVED],
            ['Goods receipts', GoodsReceivingNote::query(), Posting::EVENT_RECEIVED],
            ['Client IPCs', ClientPaymentCertificate::query()->whereIn('status', ['certified', 'partially_paid', 'paid']), Posting::EVENT_CERTIFIED],
            ['Client receipts', ClientPaymentReceipt::query(), Posting::EVENT_RECEIVED],
            ['Subcontractor certificates', SubcontractorCertificate::query()->whereIn('status', ['approved', 'paid']), Posting::EVENT_APPROVED],
        ];

        $failures = 0;
        foreach ($sources as [$label, $query, $event]) {
            $posted = 0;
            $skipped = 0;

            foreach ($query->lazyById(200) as $document) {
                $alreadyPosted = JournalEntry::where('source_type', $document::class)
                    ->where('source_id', $document->getKey())
                    ->where('event', $event)
                    ->exists();
                if ($alreadyPosted) {
                    $skipped++;

                    continue;
                }

                if ($dryRun) {
                    $posted++;

                    continue;
                }

                try {
                    DB::transaction(fn () => $this->post($document));
                    $posted++;
                } catch (LedgerException $e) {
                    $failures++;
                    $this->warn("  {$label} #{$document->getKey()}: {$e->getMessage()}");
                }
            }

            $this->line(sprintf('%-28s %s %d, already posted %d', $label, $dryRun ? 'would post' : 'posted', $posted, $skipped));
        }

        // Subcontractor certificates marked paid before payments were recorded: book the settlement
        // so Subcontractor Payable clears (no withholding is assumed; adjust manually if it applied).
        $settled = 0;
        $paidCerts = SubcontractorCertificate::where('status', 'paid')
            ->whereDoesntHave('payments')
            ->get();
        foreach ($paidCerts as $cert) {
            if ($dryRun) {
                $settled++;

                continue;
            }
            try {
                DB::transaction(function () use ($cert) {
                    $payment = SubcontractorPayment::create([
                        'payment_no' => SubcontractorPayment::nextNumber(),
                        'subcontractor_id' => $cert->subcontractor_id,
                        'subcontractor_certificate_id' => $cert->id,
                        'type' => SubcontractorPayment::TYPE_CERTIFICATE,
                        'payment_date' => ($cert->updated_at ?? now())->toDateString(),
                        'gross_amount' => (float) $cert->net_payable,
                        'withholding_rate' => 0,
                        'withholding_amount' => 0,
                        'net_paid' => (float) $cert->net_payable,
                        'payment_method' => 'Bank Transfer',
                        'reference' => 'Historical settlement',
                    ]);
                    $this->subcontracts->subcontractorPaid($payment);
                });
                $settled++;
            } catch (LedgerException $e) {
                $failures++;
                $this->warn("  Subcontractor certificate #{$cert->id}: {$e->getMessage()}");
            }
        }
        $this->line(sprintf('%-28s %s %d', 'Paid subcontractor certs', $dryRun ? 'would settle' : 'settled', $settled));

        // Muster rolls approved before approval booked the wages: book them as owed now.
        $accrued = 0;
        foreach (MusterRoll::where('status', MusterRollStatus::Approved)->whereNull('expense_id')->lazyById(200) as $roll) {
            if ($dryRun) {
                $accrued++;

                continue;
            }

            try {
                $this->musterRolls->accrue($roll);
                $accrued++;
            } catch (LedgerException $e) {
                $failures++;
                $this->warn("  Muster roll {$roll->muster_roll_no}: {$e->getMessage()}");
            }
        }
        $this->line(sprintf('%-28s %s %d', 'Approved unpaid wages', $dryRun ? 'would book' : 'booked', $accrued));

        if ($failures > 0) {
            $this->error("{$failures} document(s) could not be posted; fix them and re-run.");

            return self::FAILURE;
        }

        $this->info($dryRun ? 'Dry run complete; nothing was written.' : 'Backfill complete.');

        return self::SUCCESS;
    }

    private function post(Model $document): ?JournalEntry
    {
        return match (true) {
            $document instanceof Expense => $this->expenses->expenseApproved($document),
            $document instanceof GoodsReceivingNote => $this->payables->goodsReceived($document),
            $document instanceof ClientPaymentCertificate => $this->receivables->clientCertificateCertified($document),
            $document instanceof ClientPaymentReceipt => $this->receivables->clientPaymentReceived($document),
            $document instanceof SubcontractorCertificate => $this->subcontracts->subcontractorCertificateApproved($document),
            default => throw new LogicException('No posting rule for '.$document::class),
        };
    }
}
