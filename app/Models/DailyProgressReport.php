<?php

declare(strict_types=1);

namespace App\Models;

use App\Traits\LogsActivity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $project_id
 * @property int $user_id
 * @property Carbon|null $report_date
 * @property string|null $weather
 * @property int|null $manpower_count
 * @property string|null $work_performed
 * @property string|null $materials_received
 * @property string|null $machinery_deployed
 * @property string|null $safety_incidents
 * @property list<string>|null $photos paths on the private disk
 * @property string|null $status
 * @property-read list<string> $photo_urls
 * @property-read Project|null $project
 * @property-read User|null $author
 */
class DailyProgressReport extends Model
{
    use LogsActivity, SoftDeletes;

    protected $table = 'daily_progress_reports';

    protected $fillable = [
        'project_id',
        'user_id',
        'report_date',
        'weather',
        'manpower_count',
        'work_performed',
        'materials_received',
        'machinery_deployed',
        'safety_incidents',
        'photos',
        'status',
    ];

    protected $appends = ['photo_urls'];

    protected $casts = [
        'report_date' => 'date',
        'manpower_count' => 'integer',
        'photos' => 'array',
    ];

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
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Photos are private: each is served through a route that checks the user's role.
     *
     * @return list<string>
     */
    public function getPhotoUrlsAttribute(): array
    {
        return array_map(
            fn (int $index): string => route('projects.daily-reports.photo', [$this->id, $index]),
            array_keys($this->photos ?? []),
        );
    }

    /** Storage path of a photo. Older reports recorded its public URL instead. */
    public function photoPath(int $index): ?string
    {
        $photo = $this->photos[$index] ?? null;

        return $photo === null ? null : preg_replace('#^.*?/storage/#', '', $photo);
    }
}
