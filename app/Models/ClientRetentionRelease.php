<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Retention released by the client and collected.
 *
 * @property int $id
 * @property string $release_no
 * @property int $project_id
 * @property Carbon $release_date
 * @property string $amount
 * @property string $payment_method
 * @property string|null $reference
 * @property int|null $received_by
 * @property-read Project $project
 */
class ClientRetentionRelease extends Model
{
    protected $fillable = ['release_no', 'project_id', 'release_date', 'amount', 'payment_method', 'reference', 'received_by', 'notes'];

    protected $casts = ['release_date' => 'date', 'amount' => 'decimal:2'];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('client_retention_releases', 'release_no', 'RTR-'.date('Y').'-');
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
