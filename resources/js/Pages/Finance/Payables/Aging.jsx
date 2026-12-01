import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import PayablesShell from '@/Components/Payables/PayablesShell';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const COLS = [
    { key: 'current', label: 'Not yet due' },
    { key: 'd1_30', label: '1–30 days' },
    { key: 'd31_60', label: '31–60 days' },
    { key: 'd61_90', label: '61–90 days' },
    { key: 'd90_plus', label: 'Over 90 days' },
];

export default function Aging({ report, asOf }) {
    const [date, setDate] = useState(asOf);

    return (
        <PayablesShell title="Vendor Aging" subtitle="Approved, unpaid supplier balances by how far past their due date they are.">
            <form onSubmit={(e) => { e.preventDefault(); router.get('/finance/payables/aging', { as_of: date }, { preserveState: true }); }} className="flex items-end gap-3">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span className="block mb-1">As of</span>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                </label>
                <button type="submit" className={buttonClass}>Apply</button>
            </form>

            <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        <tr>
                            <th className="text-left py-3 px-4">Supplier</th>
                            {COLS.map((c) => <th key={c.key} className="text-right py-3 px-4">{c.label}</th>)}
                            <th className="text-right py-3 px-4">Total</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                        {report.rows.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-500">Nothing owed to suppliers.</td></tr>}
                        {report.rows.map((r) => (
                            <tr key={r.vendor_id}>
                                <td className="py-2.5 px-4">
                                    <Link href={`/finance/payables?vendor_id=${r.vendor_id}`} className="hover:text-indigo-600 hover:underline">{r.vendor}</Link>
                                </td>
                                {COLS.map((c) => (
                                    <td key={c.key} className={`py-2.5 px-4 text-right font-mono tabular-nums ${c.key !== 'current' && r[c.key] > 0 ? 'text-rose-600 font-bold' : ''}`}>
                                        {r[c.key] ? money(r[c.key]) : '—'}
                                    </td>
                                ))}
                                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-black">{money(r.total)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="bg-slate-50 dark:bg-slate-800/60 font-black text-slate-900 dark:text-white">
                        <tr>
                            <td className="py-3 px-4">Total</td>
                            {COLS.map((c) => <td key={c.key} className="py-3 px-4 text-right font-mono tabular-nums">{money(report.totals[c.key])}</td>)}
                            <td className="py-3 px-4 text-right font-mono tabular-nums">{money(report.totals.total)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </PayablesShell>
    );
}
