<?php

declare(strict_types=1);

namespace App\Services\Ledger;

use DomainException;

/**
 * A posting was refused (unbalanced, closed period, inactive account...).
 * Rendered as a user-facing flash error by bootstrap/app.php.
 */
class LedgerException extends DomainException {}
