<?php

declare(strict_types=1);

namespace App\Services\Approvals;

use DomainException;

/**
 * An approval was refused by policy (self-approval, over limit, wrong role).
 * Rendered as a user-facing flash error by bootstrap/app.php.
 */
class ApprovalException extends DomainException {}
