<?php

declare(strict_types=1);

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class FiscalPeriodPolicy
{
    public function reopen(User $user): Response
    {
        return $user->hasRole(UserRole::Administrator->value)
            ? Response::allow()
            : Response::deny('Only an administrator can reopen a closed period.');
    }
}
