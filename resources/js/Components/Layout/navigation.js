import { Banknote, Boxes, Building2, CheckSquare, LayoutDashboard, Settings, Truck, Users, Wallet } from 'lucide-react';

const item = (label, href, also = []) => ({ label, href, match: [href, ...also] });

const PROJECTS = {
    label: 'Projects', icon: Building2, items: [
        item('Projects', '/finance/projects'),
        item('Client certificates', '/finance/client-certificates'),
        item('Subcontractors', '/contracts/subcontractors'),
        item('Documents', '/operations/documents'),
        item('Site reports', '/projects/daily-reports'),
    ],
};

const SITE = {
    label: 'Sites', icon: Building2, items: [
        item('Documents', '/operations/documents'),
        item('Site reports', '/projects/daily-reports'),
    ],
};

const FINANCE = {
    label: 'Finance', icon: Banknote, items: [
        item('Overview', '/finance'),
        item('Expenses', '/finance/expenses', ['/admin/requests/finance']),
        item('Payables', '/finance/payables'),
        item('Receivables', '/finance/receivables'),
        item('General ledger', '/finance/ledger/trial-balance', ['/finance/ledger']),
        item('Fixed assets', '/finance/assets'),
        item('Taxes', '/finance/tax'),
    ],
};

const INVENTORY = {
    label: 'Inventory', icon: Boxes, items: [
        item('Overview', '/inventory'),
        item('Stock', '/inventory/items', ['/inventory/asset-classifications']),
        item('Requisitions', '/inventory/requisitions'),
        item('Purchase orders', '/inventory/purchase-orders'),
        item('Goods receiving', '/inventory/goods-receiving'),
        item('Suppliers', '/inventory/vendors'),
        item('Store issues', '/inventory/issues'),
        item('Warehouses', '/inventory/warehouses'),
        item('Equipment loans', '/inventory/loans', ['/admin/requests/items']),
        item('Valuation', '/inventory/valuation'),
    ],
};

const EQUIPMENT = {
    label: 'Equipment', icon: Truck, items: [
        item('Fleet', '/inventory/equipment', ['/equipment']),
        item('Maintenance', '/equipment/maintenance'),
    ],
};

const PEOPLE = {
    label: 'People', icon: Users, items: [
        item('Overview', '/hr'),
        item('Employees', '/hr/employees'),
        item('Attendance', '/hr/attendance'),
        item('Leave', '/hr/leaves', ['/admin/requests/leave-approvals']),
    ],
};

const PAYROLL = {
    label: 'Payroll', icon: Wallet, items: [
        item('Staff payroll', '/payroll'),
        item('Casual workers', '/labor/workers'),
        item('Daily wages', '/labor/muster-rolls'),
    ],
};

const ADMINISTRATION = {
    label: 'Administration', icon: Settings, items: [
        item('Users', '/admin/users'),
        item('Roles', '/admin/roles'),
        item('Activity log', '/admin/activity-logs'),
        item('Attendance settings', '/admin/attendance-settings'),
        item('System settings', '/admin/system-settings'),
        item('Notification templates', '/admin/notification-templates'),
        item('Maintenance', '/admin/maintenance'),
        item('Trash', '/admin/trash'),
    ],
};

const GROUPS = {
    admin: [PROJECTS, FINANCE, INVENTORY, EQUIPMENT, PEOPLE, PAYROLL, ADMINISTRATION],
    finance: [PROJECTS, FINANCE, PAYROLL],
    inventory: [INVENTORY, EQUIPMENT, SITE],
    hr: [PEOPLE, PAYROLL, SITE],
};

const CREATE = {
    admin: [['Expense', '/finance/expenses/create'], ['Project', '/finance/projects/create'], ['Purchase order', '/inventory/purchase-orders/create'], ['Employee', '/hr/employees/create'], ['User', '/admin/users/create']],
    finance: [['Expense', '/finance/expenses/create'], ['Client certificate', '/finance/client-certificates/create'], ['Supplier invoice', '/finance/payables/create'], ['Daily wages', '/labor/muster-rolls/create'], ['Project', '/finance/projects/create']],
    inventory: [['Requisition', '/inventory/requisitions/create'], ['Purchase order', '/inventory/purchase-orders/create'], ['Goods receipt', '/inventory/goods-receiving/create'], ['Store issue', '/inventory/issues/create'], ['Work order', '/equipment/maintenance/create'], ['Equipment loan', '/inventory/loans/create']],
    hr: [['Employee', '/hr/employees/create'], ['Leave request', '/hr/leaves/create'], ['Daily wages', '/labor/muster-rolls/create']],
};

/** The menu for a role area, with the entry of the current page marked: the longest matching path wins. */
export function navigationFor(area, url) {
    const path = url.split(/[?#]/)[0].replace(/\/$/, '') || '/';
    const home = { label: 'Dashboard', href: `/${area ?? ''}`, icon: LayoutDashboard, match: [`/${area ?? ''}`] };
    const approvals = { label: 'Approvals', href: '/approvals', icon: CheckSquare, match: ['/approvals'], badge: true };
    // The area's own overview is the dashboard entry at the top.
    const groups = (GROUPS[area] ?? []).map((group) => ({ ...group, items: group.items.filter((entry) => entry.href !== home.href) }));

    const score = (entry) => Math.max(0, ...entry.match.map((prefix) => (path === prefix || path.startsWith(`${prefix}/`) ? prefix.length : 0)));
    const all = [home, approvals, ...groups.flatMap((group) => group.items)];
    const best = Math.max(...all.map(score));
    // Dashboards match only exactly: /finance is not the parent of every finance page here.
    const isActive = (entry) => best > 0 && score(entry) === best && (entry.match[0].split('/').length > 2 || path === entry.match[0] || !['/admin', '/finance', '/inventory', '/hr'].includes(entry.match[0]));

    return {
        top: [home, approvals].map((entry) => ({ ...entry, active: isActive(entry) })),
        groups: groups.map((group) => ({ ...group, items: group.items.map((entry) => ({ ...entry, active: isActive(entry) })) })),
        create: CREATE[area] ?? [],
    };
}
