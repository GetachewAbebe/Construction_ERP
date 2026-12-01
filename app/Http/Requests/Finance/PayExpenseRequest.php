<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\Expense;
use Illuminate\Foundation\Http\FormRequest;

class PayExpenseRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Expense $expense */
        $expense = $this->route('expense');

        return [
            'paid_at' => ['required', 'date', 'before_or_equal:today', 'after_or_equal:'.$expense->expense_date->toDateString()],
            'payment_method' => ['required', 'string', 'in:Cash,Bank Transfer,CPO,Cheque,telebirr'],
            'payment_reference' => ['nullable', 'string', 'max:100'],
        ];
    }
}
