<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;

/** Finance reads employee records for payroll; only HR and administrators maintain them. */
class EmployeePolicy
{
    public function create(User $user): bool
    {
        return $this->maintains($user);
    }

    public function update(User $user): bool
    {
        return $this->maintains($user);
    }

    public function delete(User $user): bool
    {
        return $this->maintains($user);
    }

    private function maintains(User $user): bool
    {
        return $user->hasAnyRole([UserRole::Administrator->value, UserRole::HumanResourceManager->value]);
    }
}
