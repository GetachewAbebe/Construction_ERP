import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, FileText, Trash2 } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const EDITABLE = ['absent_days', 'taxable_allowances', 'non_taxable_allowances', 'overtime', 'other_deductions'];

function LineRow({ run, line, draft }) {
    const [editing, setEditing] = useState(false);
    const form = useForm(Object.fromEntries([...EDITABLE, 'other_deductions_note'].map((k) => [k, line[k] ?? ''])));
    const cell = 'py-2 px-2 text-right font-mono tabular-nums';
    const input = (k) => <input type="number" min="0" step="0.01" value={form.data[k]} onChange={(e) => form.setData(k, e.target.value)} className={`${inputClass} w-24 text-right font-mono px-2 py-1`} aria-label={k} />;

    return (
        <tr className={editing ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}>
            <td className="py-2 px-2">
                <div className="font-semibold">{line.employee_name}</div>
                <div className="text-slate-500">{[line.position, line.department].filter(Boolean).join(' · ')}</div>
            </td>
            <td className={cell}>{money(line.basic_salary)}</td>
            <td className={cell}>{editing ? input('absent_days') : Number(line.absent_days) || '—'}</td>
            <td className={cell}>{editing ? input('taxable_allowances') : money(line.taxable_allowances)}</td>
            <td className={cell}>{editing ? input('non_taxable_allowances') : money(line.non_taxable_allowances)}</td>
            <td className={cell}>{editing ? input('overtime') : money(line.overtime)}</td>
            <td className={`${cell} font-bold`}>{money(line.gross_pay)}</td>
            <td className={cell}>{money(line.income_tax)}</td>
            <td className={cell}>{money(line.employee_pension)}</td>
            <td className={cell}>{editing ? input('other_deductions') : money(line.other_deductions)}</td>
            <td className={`${cell} font-black`}>{money(line.net_pay)}</td>
            <td className="py-2 px-2 text-right whitespace-nowrap">
                {editing ? (
                    <>
                        <button type="button" onClick={() => form.put(`/payroll/${run.id}/lines/${line.id}`, { preserveScroll: true, onSuccess: () => setEditing(false) })} className="text-xs font-bold text-indigo-600">Save</button>
                        <button type="button" onClick={() => setEditing(false)} className="ml-2 text-xs text-slate-500">Cancel</button>
                        {form.errors.other_deductions && <div className="text-[11px] text-rose-600 whitespace-normal">{form.errors.other_deductions}</div>}
                    </>
                ) : (
                    <>
                        {draft && <button type="button" onClick={() => setEditing(true)} className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Edit</button>}
                        <Link href={`/payroll/${run.id}/lines/${line.id}/payslip`} className="ml-2 inline-flex align-middle text-slate-500 hover:text-indigo-600" aria-label="Payslip"><FileText className="w-3.5 h-3.5" /></Link>
                        {draft && (
                            <button type="button" aria-label={`Remove ${line.employee_name}`} onClick={() => confirm(`Remove ${line.employee_name} from this payroll?`) && router.delete(`/payroll/${run.id}/lines/${line.id}`, { preserveScroll: true })} className="ml-2 align-middle text-slate-400 hover:text-rose-500"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                        )}
                    </>
                )}
            </td>
        </tr>
    );
}

export default function Show({ run, canApprove, rates }) {
    const draft = run.status === 'draft';
    const today = new Date().toISOString().slice(0, 10);
    const pay = useForm({ paid_at: today, payment_method: 'Bank Transfer', payment_reference: '' });
    const person = (u) => (u ? `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() : '—');

    return (
        <AuthenticatedLayout title={`Payroll ${run.run_no}`} header="Human Resources">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Payroll {run.run_no}</h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {run.period_start?.slice(0, 10)} to {run.period_end?.slice(0, 10)} · status <strong className="uppercase">{run.status}</strong> · prepared by {person(run.preparer)}{run.approver && ` · approved by ${person(run.approver)}`}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link href="/payroll" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"><ArrowLeft className="w-3.5 h-3.5" /> All runs</Link>
                        {draft && (
                            <button type="button" onClick={() => confirm(`Delete draft ${run.run_no}?`) && router.delete(`/payroll/${run.id}`)} className="px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 text-xs font-bold">Delete draft</button>
                        )}
                        {canApprove && (
                            <button type="button" onClick={() => confirm(`Approve ${run.run_no}? Net pay ${money(run.total_net_pay)} ETB will be posted as owed to staff.`) && router.post(`/payroll/${run.id}/approve`, {}, { preserveScroll: true })} className={buttonClass}>
                                <CheckCircle2 className="w-4 h-4" /> Approve payroll
                            </button>
                        )}
                    </div>
                </div>

                {draft && !canApprove && (
                    <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-200">
                        Draft. Edit absences (salary ÷ {rates.days_per_month} per day), allowances, overtime and deductions, then ask an administrator other than the preparer to approve it.
                    </div>
                )}

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    {[
                        ['Gross pay', run.total_gross],
                        ['Income tax (PAYE)', run.total_income_tax],
                        [`Employee pension ${rates.employee_pension}%`, run.total_employee_pension],
                        [`Employer pension ${rates.employer_pension}%`, run.total_employer_pension],
                        ['Net pay', run.total_net_pay],
                    ].map(([label, v]) => (
                        <div key={label} className={`${cardClass} p-4`}>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
                            <div className="text-lg font-black mt-1 tabular-nums text-slate-900 dark:text-white">{money(v)}</div>
                        </div>
                    ))}
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-2">Employee</th>
                                <th className="text-right py-3 px-2">Basic</th>
                                <th className="text-right py-3 px-2">Absent days</th>
                                <th className="text-right py-3 px-2">Taxable allow.</th>
                                <th className="text-right py-3 px-2">Non-taxable allow.</th>
                                <th className="text-right py-3 px-2">Overtime</th>
                                <th className="text-right py-3 px-2">Gross</th>
                                <th className="text-right py-3 px-2">Income tax</th>
                                <th className="text-right py-3 px-2">Pension 7%</th>
                                <th className="text-right py-3 px-2">Other ded.</th>
                                <th className="text-right py-3 px-2">Net pay</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {run.lines.length === 0 && <tr><td colSpan={12} className="py-10 text-center text-slate-500">No active salaried employees for this month.</td></tr>}
                            {run.lines.map((line) => <LineRow key={line.id} run={run} line={line} draft={draft} />)}
                        </tbody>
                    </table>
                </div>

                {run.status === 'approved' && (
                    <form onSubmit={(e) => { e.preventDefault(); pay.post(`/payroll/${run.id}/pay`, { preserveScroll: true }); }} className={`${cardClass} p-4 flex flex-wrap items-end gap-3`}>
                        <span className="text-sm font-black text-slate-900 dark:text-white w-full">Record salary payment of {money(run.total_net_pay)} ETB</span>
                        <input type="date" max={today} required value={pay.data.paid_at} onChange={(e) => pay.setData('paid_at', e.target.value)} className={inputClass} aria-label="Paid on" />
                        <select value={pay.data.payment_method} onChange={(e) => pay.setData('payment_method', e.target.value)} className={inputClass} aria-label="Method">
                            {['Bank Transfer', 'Cheque', 'Cash'].map((m) => <option key={m}>{m}</option>)}
                        </select>
                        <input value={pay.data.payment_reference} onChange={(e) => pay.setData('payment_reference', e.target.value)} className={inputClass} placeholder="Bank batch / cheque no." aria-label="Reference" />
                        <button type="submit" disabled={pay.processing} className={buttonClass}>Record payment</button>
                        {Object.values(pay.errors).length > 0 && <p className="w-full text-xs text-rose-600">{Object.values(pay.errors).join(' ')}</p>}
                    </form>
                )}
                {run.status === 'paid' && (
                    <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs text-emerald-800 dark:text-emerald-200">
                        Paid on {run.paid_at?.slice(0, 10)} by {run.payment_method}{run.payment_reference && ` (ref ${run.payment_reference})`}.
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
