<?php

declare(strict_types=1);

namespace App\Enums;

use App\Enums\Concerns\HasOptions;

enum UserRole: string
{
    use HasOptions;

    case Administrator = 'Administrator';
    case HumanResourceManager = 'HumanResourceManager';
    case InventoryManager = 'InventoryManager';
    case FinancialManager = 'FinancialManager';

    public function label(): string
    {
        return match ($this) {
            self::Administrator => 'Administrator',
            self::HumanResourceManager => 'Human Resource Manager',
            self::InventoryManager => 'Inventory Manager',
            self::FinancialManager => 'Financial Manager',
        };
    }

    /**
     * The application area (route-name prefix) this role works in: admin, hr, inventory, finance.
     */
    public function area(): string
    {
        return match ($this) {
            self::Administrator => 'admin',
            self::HumanResourceManager => 'hr',
            self::InventoryManager => 'inventory',
            self::FinancialManager => 'finance',
        };
    }

    /**
     * What the role does in the system, as shown to users. The routes and policies decide.
     *
     * @return list<string>
     */
    public function responsibilities(): array
    {
        return match ($this) {
            self::Administrator => ['Every area of the system', 'Users, roles and system settings', 'Reopening closed accounting periods', 'Document status and deletion'],
            self::HumanResourceManager => ['Employees, attendance and leave', 'Preparing staff payroll', 'Casual workers and daily wages', 'Site reports and project documents'],
            self::InventoryManager => ['Stock, warehouses and store issues', 'Requisitions, purchase orders and goods receiving', 'Equipment and maintenance', 'Site reports and project documents'],
            self::FinancialManager => ['Projects, budgets and client billing', 'Expenses, payables, receivables and taxes', 'General ledger and fixed assets', 'Payroll, casual wages and subcontractors', 'Reading employee records'],
        };
    }

    /**
     * Roles in priority order, for users who hold more than one.
     *
     * @return list<self>
     */
    public static function byPriority(): array
    {
        return [self::Administrator, self::HumanResourceManager, self::InventoryManager, self::FinancialManager];
    }
}
