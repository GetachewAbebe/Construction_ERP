<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use Illuminate\Foundation\Http\FormRequest;

class StoreJournalEntryRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'entry_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:500'],
            'project_id' => ['nullable', 'integer', 'exists:projects,id'],
            'lines' => ['required', 'array', 'min:2', 'max:50'],
            'lines.*.ledger_account_id' => ['required', 'integer', 'exists:ledger_accounts,id'],
            'lines.*.debit' => ['nullable', 'numeric', 'min:0', 'decimal:0,2'],
            'lines.*.credit' => ['nullable', 'numeric', 'min:0', 'decimal:0,2'],
            'lines.*.memo' => ['nullable', 'string', 'max:500'],
            'lines.*.project_id' => ['nullable', 'integer', 'exists:projects,id'],
        ];
    }
}
