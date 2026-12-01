<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Unused materials returned from site to store, against a store issue voucher.
 *
 * @property int $id
 * @property string $return_no
 * @property int $material_issue_id
 * @property Carbon $return_date
 * @property string $returned_by_name
 * @property string|null $reason
 * @property string $total_value
 * @property int|null $received_by
 * @property-read MaterialIssue $issue
 */
class MaterialReturn extends Model
{
    protected $fillable = ['return_no', 'material_issue_id', 'return_date', 'returned_by_name', 'reason', 'total_value', 'received_by'];

    protected $casts = ['return_date' => 'date', 'total_value' => 'decimal:2'];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('material_returns', 'return_no', 'MRN-'.date('Y').'-');
    }

    /**
     * @return BelongsTo<MaterialIssue, $this>
     */
    public function issue(): BelongsTo
    {
        return $this->belongsTo(MaterialIssue::class, 'material_issue_id');
    }

    /**
     * @return HasMany<MaterialReturnItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(MaterialReturnItem::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by');
    }
}
