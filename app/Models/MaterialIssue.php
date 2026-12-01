<?php

declare(strict_types=1);

namespace App\Models;

use App\Services\DocumentNumbers;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * Store issue voucher: materials issued from a warehouse and charged to a project.
 *
 * @property int $id
 * @property string $issue_no
 * @property int $warehouse_id
 * @property int $project_id
 * @property Carbon $issue_date
 * @property string $issued_to
 * @property string|null $purpose
 * @property string $total_value
 * @property int|null $issued_by
 * @property-read Collection<int, MaterialIssueItem> $items
 * @property int|null $project_cost_code_id
 */
class MaterialIssue extends Model
{
    protected $fillable = ['issue_no', 'warehouse_id', 'project_id', 'issue_date', 'issued_to', 'purpose', 'total_value', 'issued_by', 'project_cost_code_id'];

    protected $casts = [
        'issue_date' => 'date',
        'total_value' => 'decimal:2',
    ];

    public static function nextNumber(): string
    {
        return DocumentNumbers::next('material_issues', 'issue_no', 'SIV-'.date('Y').'-');
    }

    /**
     * @return HasMany<MaterialIssueItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(MaterialIssueItem::class);
    }

    /**
     * @return HasMany<MaterialReturn, $this>
     */
    public function returns(): HasMany
    {
        return $this->hasMany(MaterialReturn::class);
    }

    /**
     * @return BelongsTo<Warehouse, $this>
     */
    public function warehouse(): BelongsTo
    {
        return $this->belongsTo(Warehouse::class);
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
    public function issuer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by');
    }
}
