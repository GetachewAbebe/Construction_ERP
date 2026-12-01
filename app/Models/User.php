<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Traits\LogsActivity;
use Illuminate\Auth\MustVerifyEmail as MustVerifyEmailTrait;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Traits\HasRoles;

/**
 * @property int $id
 * @property string|null $first_name
 * @property string|null $middle_name
 * @property string|null $last_name
 * @property string $name
 * @property string $email
 * @property string|null $password
 * @property string|null $role
 * @property string|null $phone_number
 * @property string|null $position
 * @property string|null $department
 * @property string|null $status
 * @property string|null $bio
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read Employee|null $employee
 * @property-read int|null $employee_id
 */
class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, HasRoles, LogsActivity, MustVerifyEmailTrait, Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'first_name',
        'middle_name',
        'last_name',
        'email',
        'password',
        'role',
        'phone_number',
        'position',
        'department',
        'status',
        'bio',
    ];

    protected $attributes = [
        'status' => UserStatus::Active->value,
    ];

    public function isActive(): bool
    {
        return $this->status === UserStatus::Active->value;
    }

    /**
     * Get the user's full name.
     */
    public function getNameAttribute(): string
    {
        return trim((string) preg_replace('/\s+/', ' ', "{$this->first_name} {$this->middle_name} {$this->last_name}"));
    }

    /**
     * Set the user's full name (helper).
     */
    public function setNameAttribute(string $value): void
    {
        $parts = explode(' ', $value);
        $this->attributes['first_name'] = array_shift($parts);
        $this->attributes['last_name'] = array_pop($parts);
        $this->attributes['middle_name'] = implode(' ', $parts);
    }

    /**
     * Get primary role name.
     */
    public function getRoleAttribute(): ?string
    {
        $roleName = $this->getRoleNames()->first();
        if ($roleName !== null && $roleName !== '') {
            return $roleName;
        }

        return isset($this->attributes['role']) ? (string) $this->attributes['role'] : null;
    }

    /**
     * Set primary role name.
     */
    public function setRoleAttribute(?string $value): void
    {
        $this->attributes['role'] = $value;
    }

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
    ];

    /**
     * @return HasOne<Employee, $this>
     */
    public function employee(): HasOne
    {
        return $this->hasOne(Employee::class);
    }

    /**
     * Get the linked employee ID if one exists.
     */
    public function getEmployeeIdAttribute(): ?int
    {
        return $this->employee?->id;
    }

    /**
     * The user's main role (Spatie roles are the source of truth), by priority.
     */
    public function primaryRole(): ?UserRole
    {
        foreach (UserRole::byPriority() as $role) {
            if ($this->hasRole($role->value)) {
                return $role;
            }
        }

        return null;
    }

    /**
     * Application area of the user's main role: admin, hr, inventory or finance.
     */
    public function area(): ?string
    {
        return $this->primaryRole()?->area();
    }

    /**
     * Dashboard route for the user's role, or 'home' when the user has no known role.
     */
    public function getDashboardRouteName(): string
    {
        $area = $this->area();

        return $area !== null ? "{$area}.dashboard" : 'home';
    }

    /**
     * Returns the direct URL to the user's profile/edit page.
     */
    public function getProfileUrl(): string
    {
        return route($this->getProfileRouteName('show'));
    }

    /**
     * Profile route name for the user's area (show / edit / update).
     */
    public function getProfileRouteName(string $action = 'show'): string
    {
        return ($this->area() ?? 'admin').".profile.{$action}";
    }

    /**
     * Centralized Notification Counts by Module
     */
    public function getUnreadCountByModule(string $module): int
    {
        $types = [
            'hr' => ['leave_request', 'leave_status', 'attendance_alert'],
            'inventory' => ['inventory_request', 'inventory_status', 'stock_alert'],
            'finance' => ['expense_request', 'expense_status', 'budget_alert'],
        ];

        if (! isset($types[$module])) {
            return 0;
        }

        // POSTGRES COMPATIBLE FIX:
        // Use whereJsonContains which works seamlessly across MySQL and Postgres
        // Or if 'data' is text, we cannot use ->> operator directly without ensuring column type.
        // Assuming 'data' is JSONB or JSON column on notifications table (Laravel Standard).
        // If it is TEXT, we must cast:
        // return $this->unreadNotifications()->whereRaw("data::jsonb->>'type' in (?,?,?)", ...)
        // However, Laravel's whereJsonContains is the safest abstraction usually.
        // BUT 'whereIn' on a JSON key is tricky.

        // Simpler fallback: Filter in PHP collection if volume is low (usually unread count < 100).
        // Or use proper Json query.

        return $this->unreadNotifications()
            ->where(function ($query) use ($types, $module) {
                foreach ($types[$module] as $type) {
                    $query->orWhere('data', 'like', '%"type":"'.$type.'"%');
                }
            })
            ->count();
    }

    /**
     * System-Wide Avatar Resolution
     * Centralizes profile picture logic for the entire platform.
     */
    public function getAvatarUrlAttribute(): ?string
    {
        return $this->employee ? $this->employee->profile_picture_url : null;
    }

    /**
     * Generate a URL-friendly slug based on role and name.
     */
    public function getSlugAttribute(): string
    {
        $rolePart = str_replace(' ', '-', strtolower($this->role ?? 'user'));
        $namePart = str_replace(' ', '-', strtolower($this->name));

        return "{$rolePart}-{$namePart}";
    }

    /**
     * Users holding any of the given roles (UserRole values). Unknown role names are ignored
     * instead of throwing, so a missing role never breaks a notification.
     *
     * @param  list<string>  $roles
     * @return Collection<int, User>
     */
    public static function withAnyRole(array $roles): Collection
    {
        $existing = Role::whereIn('name', $roles)->pluck('name')->all();

        return $existing === [] ? new Collection : self::role($existing)->get();
    }
}
