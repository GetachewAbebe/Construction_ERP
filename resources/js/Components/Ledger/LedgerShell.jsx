import { Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { BookOpen } from 'lucide-react';

const TABS = [
    { label: 'Trial Balance', href: '/finance/ledger/trial-balance' },
    { label: 'Profit & Loss', href: '/finance/ledger/profit-loss' },
    { label: 'Journal', href: '/finance/ledger/journal' },
    { label: 'Chart of Accounts', href: '/finance/ledger/accounts' },
    { label: 'Fiscal Periods', href: '/finance/ledger/periods' },
];

export const money = (value) =>
    Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const inputClass =
    'px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30';

export const buttonClass =
    'inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer';

export const cardClass = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900';

export default function LedgerShell({ title, subtitle, actions, children }) {
    const { url } = usePage();

    return (
        <AuthenticatedLayout title={title} header="General Ledger">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                            <BookOpen className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
                            {title}
                        </h1>
                        {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
                    </div>
                    {actions}
                </div>

                <nav className="flex gap-1 overflow-x-auto -mx-1 px-1" aria-label="Ledger sections">
                    {TABS.map((tab) => {
                        const active = url.startsWith(tab.href);
                        return (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                className={`whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                                    active
                                        ? 'bg-indigo-600 text-white'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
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

export function ProjectSelect({ projects, value, onChange }) {
    return (
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={inputClass}>
            <option value="">All projects</option>
            {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
            ))}
        </select>
    );
}
