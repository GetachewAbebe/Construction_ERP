<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ProjectStatus;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Validation\Rule;

/**
 * A budget line of a project (WBS / BOQ section).
 *
 * @property int $id
 * @property int $project_id
 * @property string $code
 * @property string $name
 * @property string $category
 * @property string $original_budget
 * @property string $approved_changes
 * @property-read Project $project
 */
class ProjectCostCode extends Model
{
    public const CATEGORIES = ['materials', 'labor', 'subcontract', 'equipment', 'overhead', 'other'];

    protected $fillable = ['project_id', 'code', 'name', 'category', 'original_budget', 'approved_changes'];

    protected $casts = [
        'original_budget' => 'decimal:2',
        'approved_changes' => 'decimal:2',
    ];

    /**
     * Cost codes of open projects, for form dropdowns.
     *
     * @return Collection<int, ProjectCostCode>
     */
    public static function options(): Collection
    {
        return self::query()
            ->whereHas('project', fn ($q) => $q->whereIn('status', ProjectStatus::open()))
            ->orderBy('code')
            ->get(['id', 'project_id', 'code', 'name']);
    }

    /**
     * Validation rule: the cost code must belong to the given project.
     *
     * @return list<mixed>
     */
    public static function rule(mixed $projectId): array
    {
        return ['nullable', 'integer', Rule::exists('project_cost_codes', 'id')->where('project_id', (int) $projectId)];
    }

    public function revisedBudget(): float
    {
        return round((float) $this->original_budget + (float) $this->approved_changes, 2);
    }

    public function label(): string
    {
        return "{$this->code} {$this->name}";
    }

    /**
     * @return BelongsTo<Project, $this>
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
