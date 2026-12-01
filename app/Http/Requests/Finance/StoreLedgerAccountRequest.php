<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\LedgerAccount;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLedgerAccountRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:20', 'regex:/^[0-9A-Za-z.\-]+$/', 'unique:ledger_accounts,code'],
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::in(LedgerAccount::TYPES)],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
