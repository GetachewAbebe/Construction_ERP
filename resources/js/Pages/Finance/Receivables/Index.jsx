import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { HandCoins } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const COLS = [
    { key: 'current', label: 'Not yet due' },
    { key: 'd1_30', label: '1–30' },
    { key: 'd31_60', label: '31–60' },
    { key: 'd61_90', label: '61–90' },
    { key: 'd90_plus', label: '90+' },
];

function ReceiptForm({ title, url, dateField, projects, help, defaultProject }) {
    const today = new Date().toISOString().slice(0, 10);
    const form = useForm({ project_id: defaultProject ?? '', amount: '', [dateField]: today, payment_method: 'Bank Transfer', reference: '', notes: '' });

    return (
        <form onSubmit={(e) => { e.preventDefault(); form.post(url, { preserveScroll: true, onSuccess: () => form.reset('amount', 'reference', 'notes') }); }} className={`${cardClass} p-4 space-y-3`}>
            <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white">{title}</h2>
                <p className="text-[11px] text-slate-500">{help}</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
                <select required value={form.data.project_id} onChange={(e) => form.setData('project_id', e.target.value)} className={inputClass} aria-label="Project">
                    <option value="">Project</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min="0.01" step="0.01" required value={form.data.amount} onChange={(e) => form.setData('amount', e.target.value)} className={`${inputClass} font-mono`} placeholder="Amount (ETB)" aria-label="Amount" />
                <input type="date" required max={today} value={form.data[dateField]} onChange={(e) => form.setData(dateField, e.target.value)} className={inputClass} aria-label="Date received" />
                <select value={form.data.payment_method} onChange={(e) => form.setData('payment_method', e.target.value)} className={inputClass} aria-label="Method">
                    {['Bank Transfer', 'CPO', 'Cheque', 'Cash'].map((m) => <option key={m}>{m}</option>)}
                </select>
                <input value={form.data.reference} onChange={(e) => form.setData('reference', e.target.value)} className={inputClass} placeholder="Reference" aria-label="Reference" />
                <input value={form.data.notes} onChange={(e) => form.setData('notes', e.target.value)} className={inputClass} placeholder="Notes" aria-label="Notes" />
            </div>
            {Object.values(form.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
            <div className="flex justify-end"><button type="submit" disabled={form.processing} className={buttonClass}>Record</button></div>
        </form>
    );
}

export default function Index({ aging, asOf, projects, advances, releases }) {
    const [date, setDate] = useState(asOf);
    const t = aging.totals;

    return (
        <AuthenticatedLayout title="Client Receivables" header="Finance & Commercial">
            <div className="space-y-6">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                        <HandCoins className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Client Receivables
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Certified amounts not yet paid by age, retention still held by clients, and advances not yet recovered.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className={`${cardClass} p-4`}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Certified, unpaid</div><div className="text-lg font-black mt-1 tabular-nums">{money(t.total)} ETB</div><div className="text-[11px] text-rose-600">{money(t.d1_30 + t.d31_60 + t.d61_90 + t.d90_plus)} overdue</div></div>
                    <div className={`${cardClass} p-4`}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Retention held by clients</div><div className="text-lg font-black mt-1 tabular-nums">{money(t.retention_held)} ETB</div></div>
                    <div className={`${cardClass} p-4`}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Advance not yet recovered</div><div className="text-lg font-black mt-1 tabular-nums">{money(t.advance_outstanding)} ETB</div></div>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); router.get('/finance/receivables', { as_of: date }, { preserveState: true }); }} className="flex items-end gap-3">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300"><span className="block mb-1">As of</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} /></label>
                    <button type="submit" className={buttonClass}>Apply</button>
                </form>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-3">Project</th>
                                {COLS.map((c) => <th key={c.key} className="text-right py-3 px-3">{c.label}</th>)}
                                <th className="text-right py-3 px-3">Total due</th>
                                <th className="text-right py-3 px-3">Retention held</th>
                                <th className="text-right py-3 px-3">Advance outstanding</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {aging.rows.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-slate-500">Nothing receivable.</td></tr>}
                            {aging.rows.map((r) => (
                                <tr key={r.project_id}>
                                    <td className="py-2.5 px-3"><Link href={`/finance/client-certificates?project_id=${r.project_id}`} className="hover:text-indigo-600 hover:underline">{r.project}</Link></td>
                                    {COLS.map((c) => (
                                        <td key={c.key} className={`py-2.5 px-3 text-right font-mono tabular-nums ${c.key !== 'current' && r[c.key] > 0 ? 'text-rose-600 font-bold' : ''}`}>{r[c.key] ? money(r[c.key]) : '—'}</td>
                                    ))}
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-black">{money(r.total)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(r.retention_held)}</td>
                                    <td className={`py-2.5 px-3 text-right font-mono tabular-nums ${r.advance_outstanding < 0 ? 'text-amber-600' : ''}`} title={r.advance_outstanding < 0 ? 'More advance recovered than recorded as received: record the advance receipt.' : undefined}>{money(r.advance_outstanding)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {aging.rows.some((r) => r.advance_outstanding < 0) && (
                    <p className="text-xs text-amber-600">A negative advance means certificates recovered an advance that was never recorded as received. Record the original advance receipt below.</p>
                )}

                <div className="grid gap-6 lg:grid-cols-2">
                    <ReceiptForm title="Advance payment received" url="/finance/receivables/advances" dateField="receipt_date" projects={projects} help="Mobilisation advance from the client. It is recovered through the advance deduction on each certificate." />
                    <ReceiptForm title="Retention released by client" url="/finance/receivables/retention-releases" dateField="release_date" projects={projects} help="Retention money paid back by the client (e.g. 50% at practical completion, 50% after the defects period)." />
                </div>

                <div className="grid gap-6 lg:grid-cols-2 text-xs">
                    {[['Advances received', advances, 'receipt_no', 'receipt_date'], ['Retention collected', releases, 'release_no', 'release_date']].map(([title, list, no, d]) => (
                        <div key={title} className={`${cardClass} p-4 space-y-1`}>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white mb-1">{title}</h3>
                            {list.length === 0 && <p className="text-slate-500">None yet.</p>}
                            {list.map((x) => (
                                <div key={x.id} className="flex justify-between"><span><span className="font-mono font-bold">{x[no]}</span> · {x[d]?.slice(0, 10)} · {x.project?.name}</span><span className="font-mono">{money(x.amount)}</span></div>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
