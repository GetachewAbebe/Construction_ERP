<?php

declare(strict_types=1);

namespace App\Http\Requests\Labor;

use App\Services\Labor\MusterRollService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * @phpstan-import-type PayoutData from MusterRollService
 */
class PayMusterRollRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'payment_method' => ['required', 'string', 'in:cash,telebirr,cbe_birr,bank_transfer'],
            'payout_reference' => ['nullable', 'string', 'max:100'],
        ];
    }

    /**
     * @return PayoutData
     */
    public function payload(): array
    {
        /** @var PayoutData */
        return $this->validated();
    }
}
