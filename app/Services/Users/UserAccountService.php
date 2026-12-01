<?php

declare(strict_types=1);

namespace App\Services\Users;

use App\Enums\UserRole;
use App\Enums\UserStatus;
use App\Models\Employee;
use App\Models\User;
use App\Services\Approvals\ApprovalException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

/**
 * Login accounts and the employee record each one is linked to.
 *
 * @phpstan-type AccountData array{name: string, email: string, password?: string|null, role: string, phone_number?: string|null, position?: string|null, department?: string|null, status?: string|null, bio?: string|null, hire_date?: string|null, salary?: float|int|string|null}
 */
class UserAccountService
{
    /**
     * @param  AccountData  $data
     */
    public function create(array $data, ?UploadedFile $picture): User
    {
        return DB::transaction(function () use ($data, $picture) {
            $user = new User($this->attributes($data));
            $user->status = $data['status'] ?? UserStatus::Active->value;
            $user->password = Hash::make((string) ($data['password'] ?? ''));
            $user->forceFill(['email_verified_at' => now()])->save();
            $user->assignRole($data['role']);

            $this->linkEmployee($user, $data, $picture);

            return $user;
        });
    }

    /**
     * @param  AccountData  $data
     */
    public function update(User $user, array $data, ?UploadedFile $picture): User
    {
        return DB::transaction(function () use ($user, $data, $picture) {
            $status = $data['status'] ?? $user->status;
            if ($data['role'] !== UserRole::Administrator->value || $status !== UserStatus::Active->value) {
                $this->assertNotLastAdministrator($user);
            }

            $user->fill($this->attributes($data));
            $user->status = $status;
            if (! empty($data['password'])) {
                $user->password = Hash::make($data['password']);
            }
            $user->save();
            $user->syncRoles([$data['role']]);

            $this->linkEmployee($user, $data, $picture);

            return $user;
        });
    }

    public function delete(User $user, User $actor): void
    {
        if ($user->is($actor)) {
            throw new ApprovalException('You cannot delete your own account.');
        }

        DB::transaction(function () use ($user): void {
            $this->assertNotLastAdministrator($user);
            $user->tokens()->delete();
            $user->delete();
        });
    }

    /** Somebody must always be able to administer the system. */
    private function assertNotLastAdministrator(User $user): void
    {
        $administrators = User::role(UserRole::Administrator->value)
            ->where('status', UserStatus::Active->value)
            ->lockForUpdate()
            ->pluck('id');

        if ($administrators->count() === 1 && $administrators->first() === $user->id) {
            throw new ApprovalException('This is the last active administrator. Make another user an administrator first.');
        }
    }

    /**
     * @param  AccountData  $data
     * @return array<string, string|null>
     */
    private function attributes(array $data): array
    {
        return $this->nameParts($data['name']) + [
            'email' => strtolower(trim($data['email'])),
            'role' => $data['role'],
            'phone_number' => $data['phone_number'] ?? null,
            'position' => $data['position'] ?? null,
            'department' => $data['department'] ?? null,
            'bio' => $data['bio'] ?? null,
        ];
    }

    /**
     * @return array{first_name: string, middle_name: string, last_name: string}
     */
    private function nameParts(string $name): array
    {
        $parts = preg_split('/\s+/', trim($name)) ?: [];

        return [
            'first_name' => (string) array_shift($parts),
            'last_name' => (string) array_pop($parts),
            'middle_name' => implode(' ', $parts),
        ];
    }

    /**
     * Link the account to its employee record: the one already linked, or the one with the
     * same email, or a new one. Employment terms (hire date, salary) are HR data: an existing
     * employee keeps them.
     *
     * @param  AccountData  $data
     */
    private function linkEmployee(User $user, array $data, ?UploadedFile $picture): void
    {
        /** @var Employee|null $employee */
        $employee = Employee::withTrashed()->where('user_id', $user->id)->first()
            ?? Employee::withTrashed()->whereRaw('LOWER(email) = ?', [$user->email])->first();

        $details = array_filter([
            'first_name' => $user->first_name,
            'last_name' => $user->last_name ?: 'User',
            'phone' => $user->phone_number,
            'position' => $user->position,
            'department' => $user->department,
        ], fn (?string $value): bool => $value !== null && $value !== '');
        $details += ['user_id' => $user->id, 'email' => $user->email];

        if ($picture !== null) {
            if ($employee?->profile_picture) {
                Storage::disk('public')->delete($employee->profile_picture);
            }
            $details['profile_picture'] = $picture->store('employees', 'public');
        }

        if ($employee === null) {
            Employee::create($details + [
                'status' => $user->status,
                'hire_date' => $data['hire_date'] ?? now()->toDateString(),
                'salary' => $data['salary'] ?? 0,
            ]);

            return;
        }

        if ($employee->trashed()) {
            $employee->restore();
        }
        $employee->update($details);
    }
}
