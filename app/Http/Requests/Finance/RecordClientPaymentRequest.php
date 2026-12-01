<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Models\ClientPaymentCertificate;
use Illuminate\Foundation\Http\FormRequest;

class RecordClientPaymentRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var ClientPaymentCertificate $clientCertificate */
        $clientCertificate = $this->route('clientCertificate');

        return [
            'amount' => 'required|numeric|min:0.01|max:'.($clientCertificate->balance_due > 0 ? $clientCertificate->balance_due : 999999999),
            'payment_date' => 'required|date',
            'payment_method' => 'required|string|max:100',
            'bank_name' => 'nullable|string|max:100',
            'transaction_reference' => 'nullable|string|max:100',
            'notes' => 'nullable|string',
        ];
    }
}
