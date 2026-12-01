import { router } from '@inertiajs/react';
import { Lock, LockOpen } from 'lucide-react';
import LedgerShell, { money, cardClass } from '@/Components/Ledger/LedgerShell';

export default function Periods({ periods, canReopen }) {
    const close = (p) => {
        if (!window.confirm(`Close ${p.name}? Nothing more can be posted with a date in this period.`)) return;
        router.post(`/finance/ledger/periods/${p.id}/close`, {}, { preserveScroll: true });
    };
    const reopen = (p) => {
        if (!window.confirm(`Reopen ${p.name}? Postings into it will be allowed again.`)) return;
        router.post(`/finance/ledger/periods/${p.id}/reopen`, {}, { preserveScroll: true });
    };

    return (
        <LedgerShell title="Fiscal Periods" subtitle="Close a month once it is reconciled. Approvals dated in a closed month are refused.">
            <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        <tr>
                            <th className="text-left py-3 px-4">Period</th>
                            <th className="text-left py-3 px-4">Dates</th>
                            <th className="text-right py-3 px-4">Entries</th>
                            <th className="text-right py-3 px-4">Posted (ETB)</th>
                            <th className="text-left py-3 px-4">Status</th>
                            <th className="text-right py-3 px-4" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                        {periods.map((p) => {
                            const closed = p.status === 'closed';
                            return (
                                <tr key={p.id}>
                                    <td className="py-2.5 px-4 font-mono font-bold">{p.name}</td>
                                    <td className="py-2.5 px-4 text-slate-500">{p.start_date?.slice(0, 10)} – {p.end_date?.slice(0, 10)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono">{p.entries_count}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(p.entries_sum_total_amount)}</td>
                                    <td className="py-2.5 px-4">
                                        {closed ? (
                                            <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                                                <Lock className="w-3 h-3" /> Closed
                                                {p.closer && <span className="text-slate-500"> by {p.closer.first_name} {p.closer.last_name}</span>}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><LockOpen className="w-3 h-3" /> Open</span>
                                        )}
                                    </td>
                                    <td className="py-2.5 px-4 text-right">
                                        {!closed && (
                                            <button type="button" onClick={() => close(p)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-100 dark:hover:bg-slate-800">Close period</button>
                                        )}
                                        {closed && canReopen && (
                                            <button type="button" onClick={() => reopen(p)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-100 dark:hover:bg-slate-800">Reopen</button>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </LedgerShell>
    );
}
