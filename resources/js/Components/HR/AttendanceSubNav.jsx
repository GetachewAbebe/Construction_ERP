import { Link, usePage } from '@inertiajs/react';
import {
    ClipboardList,
    Calendar,
    FileSpreadsheet,
    BarChart3,
    DollarSign,
    Download,
} from 'lucide-react';

/**
 * Universal attendance & payroll navigation tab bar.
 * Context-aware: Financial managers only see payroll & wage audit tabs;
 * operational daily attendance sheets remain strictly within HR scope.
 */
export default function AttendanceSubNav({ active = 'monthly-summary', exportUrl = null }) {
    const { auth } = usePage().props;
    const user = auth?.user;

    const getNormalizedRole = () => {
        const directRole = (user?.role || '').toLowerCase();
        if (directRole) return directRole;
        if (Array.isArray(user?.roles)) {
            return user.roles.map(r => (typeof r === 'string' ? r : r?.name || '')).join(' ').toLowerCase();
        }
        if (typeof user?.roles === 'string') {
            return user.roles.toLowerCase();
        }
        return '';
    };

    const roleString = getNormalizedRole();
    const isAdmin = roleString.includes('admin');
    const isFinance = !isAdmin && (roleString.includes('financ') || roleString.includes('account'));

    const allTabs = [
        {
            id: 'overview',
            label: 'Attendance Register',
            href: '/hr/attendance',
            icon: ClipboardList,
            hrOnly: true,
        },
        {
            id: 'daily-sheet',
            label: 'Daily Attendance Sheet',
            href: '/hr/attendance/daily-sheet',
            icon: Calendar,
            hrOnly: true,
        },
        {
            id: 'weekly-sheet',
            label: 'Weekly Attendance Roster',
            href: '/hr/attendance/weekly-sheet',
            icon: FileSpreadsheet,
            hrOnly: true,
        },
        {
            id: 'monthly-summary',
            label: 'Monthly Staff Payroll',
            href: '/hr/attendance/monthly-summary',
            icon: BarChart3,
            hrOnly: false,
        },
        {
            id: 'weekly-salary',
            label: 'Weekly Wage Projections',
            href: '/hr/attendance/weekly-salary',
            icon: DollarSign,
            hrOnly: false,
        },
    ];

    // Finance only sees payroll calculation and salary credit audit tabs
    const tabs = isFinance ? allTabs.filter(tab => !tab.hrOnly) : allTabs;

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Unified Segmented Nav Pill Container */}
            <div className="p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-1 shadow-2xs">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = active === tab.id;

                    return (
                        <Link
                            key={tab.id}
                            href={tab.href}
                            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                isActive
                                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/80'
                            }`}
                        >
                            <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                            <span>{tab.label}</span>
                        </Link>
                    );
                })}
            </div>

            {/* Optional Contextual Export Action */}
            {exportUrl && (
                <a
                    href={exportUrl}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-2xs transition-all cursor-pointer self-start sm:self-auto"
                    title="Export filtered records to CSV"
                >
                    <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Export CSV Report</span>
                </a>
            )}
        </div>
    );
}
