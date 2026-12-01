import { Link, useForm } from '@inertiajs/react';
import { Wallet } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const STATUS = {
    draft: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    approved: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
    paid: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
};
const person = (u) => (u ? `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() : '—');

export default function Index({ runs, nextPeriod }) {
    const form = useForm({ period: nextPeriod });

    return (
        <AuthenticatedLayout title="Payroll" header="Human Resources">
            <div className="space-y-6">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                        <Wallet className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Monthly Payroll
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Prepare the month as a draft, have an administrator approve it (posts to the ledger), then record the salary payment.</p>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); form.post('/payroll'); }} className={`${cardClass} p-4 flex flex-wrap items-end gap-3`}>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Payroll month</span>
                        <input type="month" required value={form.data.period} onChange={(e) => form.setData('period', e.target.value)} className={inputClass} />
                    </label>
                    <button type="submit" disabled={form.processing} className={buttonClass}>Prepare payroll</button>
                    {Object.values(form.errors).length > 0 && <p className="w-full text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
                </form>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-4">Run</th>
                                <th className="text-right py-3 px-4">Employees</th>
                                <th className="text-right py-3 px-4">Gross</th>
                                <th className="text-right py-3 px-4">Income tax</th>
                                <th className="text-right py-3 px-4">Pension (7% + 11%)</th>
                                <th className="text-right py-3 px-4">Net pay</th>
                                <th className="text-left py-3 px-4">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {runs.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-500">No payroll runs yet.</td></tr>}
                            {runs.map((r) => (
                                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="py-2.5 px-4">
                                        <Link href={`/payroll/${r.id}`} className="font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline">{r.run_no}</Link>
                                        <div className="text-slate-500">Prepared by {person(r.preparer)}{r.approver && ` · approved by ${person(r.approver)}`}</div>
                                    </td>
                                    <td className="py-2.5 px-4 text-right font-mono">{r.lines_count}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(r.total_gross)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(r.total_income_tax)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(Number(r.total_employee_pension) + Number(r.total_employer_pension))}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">{money(r.total_net_pay)}</td>
                                    <td className="py-2.5 px-4"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${STATUS[r.status]}`}>{r.status}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
