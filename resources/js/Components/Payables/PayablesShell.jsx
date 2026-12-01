import { Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Receipt } from 'lucide-react';

const TABS = [
    { label: 'Supplier Invoices', href: '/finance/payables', exact: true },
    { label: 'Record Invoice', href: '/finance/payables/create' },
    { label: 'Vendor Aging', href: '/finance/payables/aging' },
];

export const STATUS = {
    pending_approval: { label: 'Awaiting Approval', cls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800' },
    approved: { label: 'Approved · Unpaid', cls: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800' },
    partially_paid: { label: 'Partially Paid', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800' },
    paid: { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800' },
    rejected: { label: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800' },
};

export function StatusBadge({ status, overdue = false }) {
    const s = STATUS[status] ?? { label: status, cls: 'bg-slate-100 text-slate-700 border-slate-200' };
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${s.cls}`}>{s.label}</span>
            {overdue && <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-600 text-white">Overdue</span>}
        </span>
    );
}

export default function PayablesShell({ title, subtitle, actions, children }) {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <AuthenticatedLayout title={title} header="Accounts Payable">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                            <Receipt className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
                            {title}
                        </h1>
                        {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
                    </div>
                    {actions}
                </div>

                <nav className="flex gap-1 overflow-x-auto -mx-1 px-1" aria-label="Payables sections">
                    {TABS.map((tab) => {
                        const active = tab.exact ? path === tab.href : path.startsWith(tab.href);
                        return (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                                    active ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                            >
                                {tab.label}
                            </Link>
                        );
                    })}
                </nav>

                {children}
            </div>
        </AuthenticatedLayout>
    );
}
