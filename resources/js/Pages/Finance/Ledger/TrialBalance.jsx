import { useState } from 'react';
import { router } from '@inertiajs/react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import LedgerShell, { money, inputClass, buttonClass, cardClass, ProjectSelect } from '@/Components/Ledger/LedgerShell';

const TYPE_LABEL = { asset: 'Asset', liability: 'Liability', equity: 'Equity', revenue: 'Revenue', expense: 'Expense' };

export default function TrialBalance({ report, filters, projects }) {
    const [asOf, setAsOf] = useState(filters.as_of);
    const [projectId, setProjectId] = useState(filters.project_id ?? '');

    const apply = (e) => {
        e.preventDefault();
        router.get('/finance/ledger/trial-balance', { as_of: asOf, project_id: projectId || undefined }, { preserveState: true });
    };

    return (
        <LedgerShell title="Trial Balance" subtitle="Net balance of every account with postings, as of the selected date.">
            <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="block mb-1">As of</span>
                    <input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={inputClass} />
                </label>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="block mb-1">Project</span>
                    <ProjectSelect projects={projects} value={projectId} onChange={setProjectId} />
                </label>
                <button type="submit" className={buttonClass}>Apply</button>
            </form>

            <div className={`${cardClass} overflow-hidden`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                            <tr>
                                <th className="text-left py-2 px-4 font-medium">Code</th>
                                <th className="text-left py-2 px-4 font-medium">Account</th>
                                <th className="text-left py-2 px-4 font-medium">Type</th>
                                <th className="text-right py-2 px-4 font-medium">Debit (ETB)</th>
                                <th className="text-right py-2 px-4 font-medium">Credit (ETB)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {report.rows.length === 0 && (
                                <tr><td colSpan={5} className="py-10 text-center text-slate-500">Nothing has been posted up to this date.</td></tr>
                            )}
                            {report.rows.map((row) => (
                                <tr key={row.id}>
                                    <td className="py-2.5 px-4 font-mono">{row.code}</td>
                                    <td className="py-2.5 px-4">
                                        <a href={`/finance/ledger/journal?account_id=${row.id}`} className="hover:text-blue-700 dark:hover:text-blue-400 hover:underline">{row.name}</a>
                                    </td>
                                    <td className="py-2.5 px-4 text-slate-500">{TYPE_LABEL[row.type]}</td>
                                    <td className="py-2.5 px-4 text-right tabular-nums">{row.debit ? money(row.debit) : ''}</td>
                                    <td className="py-2.5 px-4 text-right tabular-nums">{row.credit ? money(row.credit) : ''}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-slate-50 dark:bg-slate-800/60 font-semibold text-slate-900 dark:text-white">
                            <tr>
                                <td colSpan={3} className="py-3 px-4">
                                    {report.balanced ? (
                                        <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="w-4 h-4" /> Balanced</span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 text-rose-600"><AlertTriangle className="w-4 h-4" /> Out of balance</span>
                                    )}
                                </td>
                                <td className="py-3 px-4 text-right tabular-nums">{money(report.total_debit)}</td>
                                <td className="py-3 px-4 text-right tabular-nums">{money(report.total_credit)}</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        </LedgerShell>
    );
}
