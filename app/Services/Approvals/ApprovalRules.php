<?php

declare(strict_types=1);

namespace App\Services\Approvals;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * The building blocks of the approval policies: approver roles, segregation of duties
 * and amount limits. Values come from config/approvals.php.
 *
 * A refusal carries a code so it is shown to the user as a message (see bootstrap/app.php)
 * instead of a bare 403 page.
 */
class ApprovalRules
{
    public const REFUSED = 'approval-refused';

    /** The first refusal, or an approval when every rule allows it. */
    public function all(Response ...$rules): Response
    {
        foreach ($rules as $rule) {
            if ($rule->denied()) {
                return $rule;
            }
        }

        return Response::allow();
    }

    /** The user holds one of the roles allowed to decide on this document. */
    public function approver(User $user, string $type, string $documents): Response
    {
        return $this->isApprover($user, $type)
            ? Response::allow()
            : $this->refuse("You are not authorised to approve or reject {$documents}.");
    }

    public function isApprover(User $user, string $type): bool
    {
        return $user->hasAnyRole($this->approverRoles($type));
    }

    /** Segregation of duties: nobody decides on their own request, administrators included. */
    public function independent(?int $requesterId, User $approver, string $document): Response
    {
        if (! config('approvals.segregation_of_duties', true) || $requesterId !== $approver->id) {
            return Response::allow();
        }

        return $this->refuse("You cannot approve {$document} that you submitted yourself. Another authorised approver must review it.");
    }

    public function withinLimit(User $approver, string $type, float $amount, string $document): Response
    {
        $limit = $this->limitFor($approver, $type);
        if ($limit === null || $amount <= $limit) {
            return Response::allow();
        }

        return $this->refuse(sprintf(
            '%s for %s ETB exceeds your approval limit of %s ETB. It must be approved by an Administrator.',
            ucfirst($document),
            number_format($amount, 2),
            number_format($limit, 2)
        ));
    }

    /** Highest amount the user may approve for this document type; null = unlimited, 0 = no authority. */
    public function limitFor(User $approver, string $type): ?float
    {
        $best = 0.0;
        foreach ($this->limits($type) as $role => $limit) {
            if (! $approver->hasRole($role)) {
                continue;
            }
            if ($limit === null) {
                return null;
            }
            $best = max($best, (float) $limit);
        }

        return $best;
    }

    /**
     * What a role may approve, and up to which amount (null = any).
     *
     * @return list<array{label: string, limit: float|null}>
     */
    public function authorityOf(UserRole $role): array
    {
        $authority = [];
        foreach ((array) config('approvals.limits', []) as $type => $limits) {
            if (array_key_exists($role->value, $limits)) {
                $authority[] = ['label' => $this->label($type), 'limit' => $limits[$role->value] === null ? null : (float) $limits[$role->value]];
            }
        }
        foreach ((array) config('approvals.approvers', []) as $type => $roles) {
            if (in_array($role->value, $roles, true)) {
                $authority[] = ['label' => $this->label($type), 'limit' => null];
            }
        }

        return $authority;
    }

    private function label(string $type): string
    {
        return ucfirst(str_replace('_', ' ', $type));
    }

    public function purchaseOrderNeedsApproval(float $totalAmount): bool
    {
        return $totalAmount >= (float) config('approvals.purchase_order_approval_threshold', 500000);
    }

    /**
     * Document types with amount limits are decided by the roles that have one.
     *
     * @return list<string>
     */
    private function approverRoles(string $type): array
    {
        $roles = $this->limits($type) !== []
            ? array_keys($this->limits($type))
            : (array) config("approvals.approvers.{$type}", []);

        return array_values(array_map(strval(...), $roles));
    }

    /**
     * @return array<string, float|int|null>
     */
    private function limits(string $type): array
    {
        return (array) config("approvals.limits.{$type}", []);
    }

    private function refuse(string $message): Response
    {
        return Response::deny($message, self::REFUSED);
    }
}
