import { Link } from '@inertiajs/react';
import { Bell, Building2, CalendarDays, CheckSquare, LayoutDashboard, User as UserIcon } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';

const WORKSPACE_LINKS = {
    admin: [
        { label: 'Projects hub', href: '/finance/projects' },
        { label: 'Finance overview', href: '/finance' },
        { label: 'Inventory overview', href: '/inventory' },
        { label: 'Activity log', href: '/admin/activity-logs' },
    ],
    finance: [
        { label: 'Expenses ledger', href: '/finance/expenses' },
        { label: 'Client IPCs', href: '/finance/client-certificates' },
        { label: 'General ledger', href: '/finance/ledger/trial-balance' },
        { label: 'Daily wages', href: '/labor/muster-rolls' },
    ],
    inventory: [
        { label: 'Stock catalog', href: '/inventory/items' },
        { label: 'Purchase orders', href: '/inventory/purchase-orders' },
        { label: 'Heavy plant fleet', href: '/inventory/equipment' },
        { label: 'Gate passes', href: '/inventory/loans' },
    ],
    hr: [
        { label: 'Employee roster', href: '/hr/employees' },
        { label: 'Daily attendance', href: '/hr/attendance' },
        { label: 'Leave requests', href: '/hr/leaves' },
        { label: 'Staff payroll', href: '/payroll' },
    ],
};

export default function Footer({ homeUrl = '/', area, role, profileUrl, approvals = 0, unread = 0 }) {
    const year = new Date().getFullYear();
    const areaLinks = WORKSPACE_LINKS[area] ?? [];

    return (
        <footer className="mt-8 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:hidden no-print">
            <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6">
                <div className="py-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                    {/* Brand & Active Workspace */}
                    <div className="md:col-span-5 space-y-2.5">
                        <div className="flex items-center gap-2.5">
                            <span className="flex w-7 h-7 items-center justify-center rounded-lg bg-blue-700 text-white shrink-0">
                                <Building2 className="w-4 h-4" aria-hidden />
                            </span>
                            <div className="leading-tight">
                                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                                    Natanem Engineering &amp; Construction PLC
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Construction Enterprise Resource Planning
                                </div>
                            </div>
                        </div>

                        {role && (
                            <div className="pt-0.5">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden />
                                    {role} workspace
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Role-Specific Workspace Shortcuts */}
                    {areaLinks.length > 0 && (
                        <div className="md:col-span-4">
                            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5">
                                Workspace shortcuts
                            </div>
                            <nav aria-label="Workspace shortcuts" className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                                {areaLinks.map((link) => (
                                    <Link
                                        key={link.href}
                                        href={link.href}
                                        className="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors truncate"
                                    >
                                        {link.label}
                                    </Link>
                                ))}
                            </nav>
                        </div>
                    )}

                    {/* Common Account & Approvals Links */}
                    <div className={areaLinks.length > 0 ? 'md:col-span-3' : 'md:col-span-7'}>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2.5">
                            Account &amp; queue
                        </div>
                        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                            <Link
                                href={homeUrl}
                                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                            >
                                <LayoutDashboard className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
                                <span>Dashboard</span>
                            </Link>
                            <Link
                                href="/approvals"
                                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                            >
                                <CheckSquare className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
                                <span>Approvals</span>
                                {approvals > 0 && (
                                    <span className="rounded-full bg-amber-100 dark:bg-amber-950/70 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                                        {approvals}
                                    </span>
                                )}
                            </Link>
                            <Link
                                href="/notifications"
                                className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                            >
                                <Bell className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
                                <span>Notifications</span>
                                {unread > 0 && (
                                    <span className="rounded-full bg-rose-100 dark:bg-rose-950/70 px-1.5 py-0.2 text-[10px] font-semibold text-rose-700 dark:text-rose-300 tabular-nums">
                                        {unread}
                                    </span>
                                )}
                            </Link>
                            {profileUrl && (
                                <Link
                                    href={profileUrl}
                                    className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
                                >
                                    <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
                                    <span>My profile</span>
                                </Link>
                            )}
                        </nav>
                    </div>
                </div>

                <div className="py-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>&copy; {year} Natanem Engineering &amp; Construction PLC. All rights reserved.</span>
                    <div className="flex items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="w-3.5 h-3.5 text-slate-400" aria-hidden />
                            <CalendarDate date={new Date()} />
                        </span>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden>|</span>
                        <span>ETB · Addis Ababa</span>
                    </div>
                </div>
            </div>
        </footer>
    );
}
