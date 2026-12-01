<?php

declare(strict_types=1);

namespace App\Http\Requests\Finance;

use App\Services\Projects\ContractSettlementService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type ClientRetentionData from ContractSettlementService
 */
class StoreClientRetentionReleaseRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'release_date' => ['required', 'date', 'before_or_equal:today'],
            'payment_method' => ['required', 'in:Bank Transfer,CPO,Cheque,Cash'],
            'reference' => ['nullable', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return ClientRetentionData
     */
    public function payload(): array
    {
        /** @var ClientRetentionData */
        return $this->validated();
    }
}
