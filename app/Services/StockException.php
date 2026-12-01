<?php

declare(strict_types=1);

namespace App\Services;

use DomainException;

/**
 * A stock movement was refused (not enough on hand, invalid quantity, ...).
 * Rendered as a user-facing flash error by bootstrap/app.php.
 */
class StockException extends DomainException {}
