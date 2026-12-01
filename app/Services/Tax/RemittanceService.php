<?php

declare(strict_types=1);

namespace App\Services\Tax;

use App\Models\LedgerAccount;
use App\Models\StatutoryRemittance;
use App\Models\User;
use App\Services\Ledger\Ledger;
use App\Services\Ledger\LedgerReports;
use App\Services\Ledger\Postings\PayrollPostings;
use DateTimeInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Settles tax and statutory liabilities with the authorities, from ledger balances.
 *
 * @phpstan-type RemittanceData array{type: string, period: string, payment_date: string, amount?: float|int|string|null, payment_method: string, reference?: string|null, notes?: string|null}
 */
class RemittanceService
{
    public function __construct(
        private readonly Ledger $ledger,
        private readonly LedgerReports $reports,
        private readonly PayrollPostings $payrollPostings,
    ) {}

    /**
     * What is owed per type, from the ledger, as of a date.
     *
     * @return list<array{type: string, label: string, authority: string, balance: float, vat_output?: float, vat_input?: float}>
     */
    public function outstanding(DateTimeInterface|string|null $asOf = null): array
    {
        $rows = [];
        foreach (StatutoryRemittance::TYPES as $type => [$role, $label, $authority]) {
            if ($type === 'vat') {
                $output = $this->reports->accountBalance('vat_output', $asOf);
                $input = $this->reports->accountBalance('vat_input', $asOf);
                $rows[] = ['type' => $type, 'label' => $label, 'authority' => $authority, 'balance' => round($output - $input, 2), 'vat_output' => $output, 'vat_input' => $input];

                continue;
            }
            $rows[] = ['type' => $type, 'label' => $label, 'authority' => $authority, 'balance' => $this->reports->accountBalance($role, $asOf)];
        }

        return $rows;
    }

    /**
     * @param  RemittanceData  $data
     */
    public function remit(array $data, User $payer): StatutoryRemittance
    {
        $type = $data['type'];
        [$role] = StatutoryRemittance::TYPES[$type];
        $periodEnd = Carbon::parse($data['period'].'-01')->endOfMonth();

        return DB::transaction(function () use ($data, $payer, $type, $role, $periodEnd) {
            // Serialise remittances against the same liability so it cannot be paid twice.
            LedgerAccount::whereKey($this->ledger->account($role)->id)->lockForUpdate()->first();

            $fields = [
                'remittance_no' => StatutoryRemittance::nextNumber(),
                'type' => $type,
                'period_label' => $data['period'],
                'payment_date' => $data['payment_date'],
                'payment_method' => $data['payment_method'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'paid_by' => $payer->id,
            ];

            if ($type === 'vat') {
                LedgerAccount::whereKey($this->ledger->account('vat_input')->id)->lockForUpdate()->first();
                // Settle the period: output VAT up to period end, offset by input VAT available now.
                $output = min($this->reports->accountBalance('vat_output', $periodEnd), $this->reports->accountBalance('vat_output'));
                $input = max(0.0, $this->reports->accountBalance('vat_input'));
                if ($output <= 0) {
                    throw ValidationException::withMessages(['type' => 'There is no output VAT to settle for this period.']);
                }
                $offset = min($output, $input);
                $fields += [
                    'vat_output_cleared' => round($output, 2),
                    'vat_input_cleared' => round($offset, 2),
                    'amount_paid' => round($output - $offset, 2),
                ];
            } else {
                $owed = $this->reports->accountBalance($role);
                $amount = isset($data['amount']) && $data['amount'] !== '' ? round((float) $data['amount'], 2) : round(min($owed, $this->reports->accountBalance($role, $periodEnd)), 2);
                if ($amount <= 0 || Ledger::toCents($amount) > Ledger::toCents($owed)) {
                    throw ValidationException::withMessages(['amount' => 'Amount must be between 0.01 and the balance owed of '.number_format($owed, 2).'.']);
                }
                $fields['amount_paid'] = $amount;
            }

            $remittance = StatutoryRemittance::create($fields);
            $this->payrollPostings->statutoryRemitted($remittance);

            return $remittance;
        });
    }
}
