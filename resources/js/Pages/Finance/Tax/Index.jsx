import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Landmark } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const person = (u) => (u ? `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() : '—');

function RemitForm({ row, lastPeriod, onDone }) {
    const today = new Date().toISOString().slice(0, 10);
    const form = useForm({ type: row.type, period: lastPeriod, payment_date: today, amount: '', payment_method: 'Bank Transfer', reference: '', notes: '' });
    const isVat = row.type === 'vat';

    return (
        <form onSubmit={(e) => { e.preventDefault(); form.post('/finance/tax/remittances', { preserveScroll: true, onSuccess: onDone }); }} className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-6 items-end">
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Tax period<input type="month" required value={form.data.period} onChange={(e) => form.setData('period', e.target.value)} className={`${inputClass} w-full mt-1`} /></label>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Paid on<input type="date" required max={today} value={form.data.payment_date} onChange={(e) => form.setData('payment_date', e.target.value)} className={`${inputClass} w-full mt-1`} /></label>
            {!isVat && (
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Amount<input type="number" min="0.01" step="0.01" max={row.balance} value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} placeholder="Period balance" className={`${inputClass} w-full mt-1 font-mono`} /></label>
            )}
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Method
                <select value={form.data.payment_method} onChange={(e) => form.setData('payment_method', e.target.value)} className={`${inputClass} w-full mt-1`}>
                    {['Bank Transfer', 'CPO', 'Cheque', 'Cash'].map((m) => <option key={m}>{m}</option>)}
                </select>
            </label>
            <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Receipt / reference<input value={form.data.reference} onChange={(e) => form.setData('reference', e.target.value)} className={`${inputClass} w-full mt-1`} /></label>
            <button type="submit" disabled={form.processing} className={buttonClass}>{isVat ? 'Settle VAT' : 'Record payment'}</button>
            {Object.values(form.errors).length > 0 && <p className="sm:col-span-3 lg:col-span-6 text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
        </form>
    );
}

export default function Index({ outstanding, history, lastPeriod }) {
    const [open, setOpen] = useState(null);

    return (
        <AuthenticatedLayout title="Taxes & Statutory Payments" header="Finance & Commercial">
            <div className="space-y-6">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                        <Landmark className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Taxes & Statutory Payments
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Balances owed to the authorities, from the ledger. VAT, PAYE, withholding tax and pension for a month are normally due by the end of the following month.
                    </p>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    {outstanding.map((row) => (
                        <div key={row.type} className={`${cardClass} p-4`}>
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <div className="text-sm font-black text-slate-900 dark:text-white">{row.label}</div>
                                    <div className="text-[11px] text-slate-500">{row.authority}</div>
                                </div>
                                <div className="text-right">
                                    <div className={`text-lg font-black tabular-nums ${row.balance > 0 ? 'text-slate-900 dark:text-white' : 'text-emerald-600 dark:text-emerald-400'}`}>{money(row.balance)} ETB</div>
                                    {row.type === 'vat' && (
                                        <div className="text-[11px] text-slate-500">Output {money(row.vat_output)} − input {money(row.vat_input)}{row.balance < 0 && ' (credit carried forward)'}</div>
                                    )}
                                </div>
                            </div>
                            {row.balance > 0 || (row.type === 'vat' && row.vat_output > 0) ? (
                                open === row.type
                                    ? <RemitForm row={row} lastPeriod={lastPeriod} onDone={() => setOpen(null)} />
                                    : <button type="button" onClick={() => setOpen(row.type)} className="mt-3 text-xs font-bold text-indigo-600 dark:text-indigo-400">Record payment →</button>
                            ) : <div className="mt-3 text-xs text-slate-500">Nothing owed.</div>}
                        </div>
                    ))}
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <div className="px-4 py-3 text-sm font-black text-slate-900 dark:text-white">Payment history</div>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-2.5 px-4">No.</th>
                                <th className="text-left py-2.5 px-4">Type</th>
                                <th className="text-left py-2.5 px-4">Period</th>
                                <th className="text-left py-2.5 px-4">Paid on</th>
                                <th className="text-left py-2.5 px-4">Method / ref</th>
                                <th className="text-left py-2.5 px-4">By</th>
                                <th className="text-right py-2.5 px-4">Paid (ETB)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {history.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-slate-500">No remittances recorded yet.</td></tr>}
                            {history.map((r) => (
                                <tr key={r.id}>
                                    <td className="py-2.5 px-4 font-mono font-bold">{r.remittance_no}</td>
                                    <td className="py-2.5 px-4">{r.label}{r.type === 'vat' && Number(r.vat_input_cleared) > 0 && <span className="text-slate-500"> (input offset {money(r.vat_input_cleared)})</span>}</td>
                                    <td className="py-2.5 px-4 font-mono">{r.period_label}</td>
                                    <td className="py-2.5 px-4">{r.payment_date?.slice(0, 10)}</td>
                                    <td className="py-2.5 px-4">{[r.payment_method, r.reference].filter(Boolean).join(' · ')}</td>
                                    <td className="py-2.5 px-4">{person(r.payer)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(r.amount_paid)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
