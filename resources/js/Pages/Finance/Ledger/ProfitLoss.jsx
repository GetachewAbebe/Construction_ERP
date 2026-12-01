import { useState } from 'react';
import { router } from '@inertiajs/react';
import LedgerShell, { money, inputClass, buttonClass, cardClass, ProjectSelect } from '@/Components/Ledger/LedgerShell';

function Section({ title, rows, total, totalLabel }) {
    return (
        <div className={`${cardClass} overflow-hidden`}>
            <div className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60">{title}</div>
            <table className="w-full text-xs text-slate-800 dark:text-slate-200">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rows.length === 0 && <tr><td className="py-4 px-4 text-slate-500">None in this period.</td></tr>}
                    {rows.map((r) => (
                        <tr key={r.code}>
                            <td className="py-2.5 px-4 font-mono w-20">{r.code}</td>
                            <td className="py-2.5 px-4">{r.name}</td>
                            <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(r.amount)}</td>
                        </tr>
                    ))}
                </tbody>
                <tfoot className="font-black text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                    <tr>
                        <td colSpan={2} className="py-3 px-4">{totalLabel}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{money(total)}</td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
}

export default function ProfitLoss({ report, filters, projects }) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const [projectId, setProjectId] = useState(filters.project_id ?? '');

    const apply = (e) => {
        e.preventDefault();
        router.get('/finance/ledger/profit-loss', { from, to, project_id: projectId || undefined }, { preserveState: true });
    };

    const profit = report.net_profit;

    return (
        <LedgerShell title="Profit & Loss" subtitle="Revenue and expenses posted to the ledger in the selected period.">
            <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span className="block mb-1">From</span>
                    <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
                </label>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span className="block mb-1">To</span>
                    <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
                </label>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span className="block mb-1">Project</span>
                    <ProjectSelect projects={projects} value={projectId} onChange={setProjectId} />
                </label>
                <button type="submit" className={buttonClass}>Apply</button>
            </form>

            <div className="grid gap-6 lg:grid-cols-2">
                <Section title="Revenue" rows={report.revenue} total={report.total_revenue} totalLabel="Total revenue" />
                <Section title="Expenses" rows={report.expenses} total={report.total_expenses} totalLabel="Total expenses" />
            </div>

            <div className={`${cardClass} p-5 flex items-center justify-between`}>
                <span className="text-sm font-black uppercase tracking-wider text-slate-600 dark:text-slate-300">{profit >= 0 ? 'Net profit' : 'Net loss'}</span>
                <span className={`text-2xl font-black font-mono tabular-nums ${profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {money(Math.abs(profit))} ETB
                </span>
            </div>
        </LedgerShell>
    );
}
