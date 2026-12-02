import { useState } from 'react';
import { router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import LedgerShell, { buttonClass, cardClass, inputClass, money } from '@/Components/Ledger/LedgerShell';

function Section({ title, rows, total, totalLabel, extra }) {
    return (
        <section className={`${cardClass} overflow-hidden`}>
            <h2 className="px-5 py-3 text-sm font-semibold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800">{title}</h2>
            <table className="w-full text-sm text-slate-800 dark:text-slate-200">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.length === 0 && !extra && <tr><td className="px-5 py-4 text-slate-500 dark:text-slate-400">Nothing posted.</td></tr>}
                    {rows.map((row) => (
                        <tr key={row.code}>
                            <td className="w-20 px-5 py-2 font-mono text-slate-500 dark:text-slate-400">{row.code}</td>
                            <td className="px-3 py-2">{row.name}</td>
                            <td className="px-5 py-2 text-right tabular-nums">{money(row.amount)}</td>
                        </tr>
                    ))}
                    {extra}
                </tbody>
                <tfoot className="border-t border-slate-200 dark:border-slate-700 font-semibold text-slate-900 dark:text-white">
                    <tr>
                        <td colSpan={2} className="px-5 py-3">{totalLabel}</td>
                        <td className="px-5 py-3 text-right tabular-nums">{money(total)}</td>
                    </tr>
                </tfoot>
            </table>
        </section>
    );
}

export default function BalanceSheet({ report, filters }) {
    const [asOf, setAsOf] = useState(filters.as_of);

    const apply = (e) => {
        e.preventDefault();
        router.get('/finance/ledger/balance-sheet', { as_of: asOf }, { preserveState: true });
    };

    const earnings = (
        <tr>
            <td className="w-20 px-5 py-2 font-mono text-slate-500 dark:text-slate-400">—</td>
            <td className="px-3 py-2">Retained earnings <span className="text-slate-500 dark:text-slate-400">(revenue less expenses to date)</span></td>
            <td className="px-5 py-2 text-right tabular-nums">{money(report.retained_earnings)}</td>
        </tr>
    );

    return (
        <LedgerShell title="Balance sheet" subtitle="What the company owns and owes, from the ledger, as of the selected date.">
            <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="block mb-1">As of</span>
                    <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={inputClass} />
                </label>
                <button type="submit" className={buttonClass}>Apply</button>
            </form>

            <div className={`flex items-center gap-2 text-sm ${report.balanced ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                {report.balanced ? <CheckCircle2 className="w-4 h-4" aria-hidden /> : <AlertTriangle className="w-4 h-4" aria-hidden />}
                {report.balanced
                    ? 'Assets equal liabilities plus equity.'
                    : `Out of balance by ETB ${money(report.total_assets - report.total_liabilities - report.total_equity)}. Check the trial balance.`}
            </div>

            <div className="grid gap-6 lg:grid-cols-2 items-start">
                <Section title="Assets" rows={report.assets} total={report.total_assets} totalLabel="Total assets" />
                <div className="space-y-6">
                    <Section title="Liabilities" rows={report.liabilities} total={report.total_liabilities} totalLabel="Total liabilities" />
                    <Section title="Equity" rows={report.equity} total={report.total_equity} totalLabel="Total equity" extra={earnings} />
                    <div className={`${cardClass} flex items-center justify-between px-5 py-3 text-sm font-semibold text-slate-900 dark:text-white`}>
                        <span>Liabilities and equity</span>
                        <span className="tabular-nums">{money(report.total_liabilities + report.total_equity)}</span>
                    </div>
                </div>
            </div>
        </LedgerShell>
    );
}
