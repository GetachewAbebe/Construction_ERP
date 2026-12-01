<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Services\Payables\PayablesService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type CreditNoteData from PayablesService
 */
class StoreSupplierCreditNoteRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', 'in:price_adjustment,goods_return'],
            'credit_date' => ['required', 'date', 'before_or_equal:today'],
            'reason' => ['required', 'string', 'max:500'],
            'vendor_credit_note_no' => ['nullable', 'string', 'max:100'],
            'subtotal' => ['required_if:type,price_adjustment', 'nullable', 'numeric', 'min:0.01'],
            'items' => ['required_if:type,goods_return', 'nullable', 'array'],
            'items.*.supplier_invoice_item_id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'numeric', 'min:0'],
        ];
    }

    /**
     * @return CreditNoteData
     */
    public function payload(): array
    {
        /** @var CreditNoteData */
        return $this->validated();
    }
}
