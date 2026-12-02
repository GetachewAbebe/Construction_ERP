import { Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PageHeader from '@/Components/ui/PageHeader';

const TABS = [
    { label: 'Trial balance', href: '/finance/ledger/trial-balance' },
    { label: 'Profit & loss', href: '/finance/ledger/profit-loss' },
    { label: 'Balance sheet', href: '/finance/ledger/balance-sheet' },
    { label: 'Journal', href: '/finance/ledger/journal' },
    { label: 'Chart of accounts', href: '/finance/ledger/accounts' },
    { label: 'Fiscal periods', href: '/finance/ledger/periods' },
];

export { money } from '@/lib/format';

// Shared with the ledger pages; the same look as Components/ui (FormField, Button, Card).
export const inputClass =
    'rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20';

export const buttonClass =
    'inline-flex items-center justify-center gap-2 rounded-lg border border-transparent bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer';

export const cardClass = 'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900';

export default function LedgerShell({ title, subtitle, actions, children }) {
    const { url } = usePage();

    return (
        <AuthenticatedLayout title={title}>
            <div className="space-y-6">
                <PageHeader title={title} description={subtitle} actions={actions} />

                <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-800" aria-label="Ledger sections">
                    {TABS.map((tab) => {
                        const active = url.startsWith(tab.href);
                        return (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                aria-current={active ? 'page' : undefined}
                                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold transition-colors ${
                                    active
                                        ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400'
                                        : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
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
