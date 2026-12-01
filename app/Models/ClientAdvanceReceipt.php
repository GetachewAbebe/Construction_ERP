<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Advance payment received from the client for a project.
 *
 * @property int $id
 * @property string $receipt_no
 * @property int $project_id
 * @property Carbon $receipt_date
 * @property string $amount
 * @property string $payment_method
 * @property string|null $reference
 * @property int|null $received_by
 * @property-read Project $project
 */
class ClientAdvanceReceipt extends Model
{
    protected $fillable = ['receipt_no', 'project_id', 'receipt_date', 'amount', 'payment_method', 'bank_name', 'reference', 'received_by', 'notes'];

    protected $casts = ['receipt_date' => 'date', 'amount' => 'decimal:2'];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('client_advance_receipts', 'receipt_no', 'ADV-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }
}
