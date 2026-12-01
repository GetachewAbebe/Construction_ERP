import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import PayablesShell, { StatusBadge } from '@/Components/Payables/PayablesShell';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const person = (u) => (u ? `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() : '—');

function Row({ label, value, strong = false }) {
    return (
        <div className={`flex justify-between gap-4 ${strong ? 'font-black text-sm' : ''}`}>
            <span className="text-slate-500 dark:text-slate-400">{label}</span>
            <span className="font-mono tabular-nums text-right">{value}</span>
        </div>
    );
}

function CreditNoteForm({ invoice }) {
    const today = new Date().toISOString().slice(0, 10);
    const form = useForm({
        type: 'price_adjustment',
        credit_date: today,
        reason: '',
        vendor_credit_note_no: '',
        subtotal: '',
        items: invoice.items.map((it) => ({ supplier_invoice_item_id: it.id, quantity: '' })),
    });
    const setQty = (i, v) => form.setData('items', form.data.items.map((l, idx) => (idx === i ? { ...l, quantity: v } : l)));

    return (
        <form onSubmit={(e) => { e.preventDefault(); form.post(`/finance/payables/${invoice.id}/credit-notes`, { preserveScroll: true, onSuccess: () => form.reset() }); }} className={`${cardClass} p-4 space-y-3`}>
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Supplier credit note</h2>
            <div className="grid gap-3 sm:grid-cols-4">
                <select value={form.data.type} onChange={(e) => form.setData('type', e.target.value)} className={inputClass} aria-label="Type">
                    <option value="price_adjustment">Price allowance / discount</option>
                    <option value="goods_return">Goods returned to supplier</option>
                </select>
                <input type="date" required max={today} value={form.data.credit_date} onChange={(e) => form.setData('credit_date', e.target.value)} className={inputClass} aria-label="Credit date" />
                <input value={form.data.vendor_credit_note_no} onChange={(e) => form.setData('vendor_credit_note_no', e.target.value)} className={inputClass} placeholder="Supplier's credit note no." aria-label="Supplier credit note number" />
                <input required value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} className={inputClass} placeholder="Reason" aria-label="Reason" />
            </div>
            {form.data.type === 'price_adjustment' ? (
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Allowance before VAT (ETB)
                    <input type="number" min="0.01" step="0.01" required value={form.data.subtotal} onChange={(e) => form.setData('subtotal', e.target.value)} className={`${inputClass} w-48 ml-2 font-mono`} />
                    <span className="ml-2 font-normal text-slate-500">VAT {Number(invoice.tax_rate)}% and withholding {Number(invoice.withholding_rate)}% are reversed proportionally.</span>
                </label>
            ) : (
                <table className="w-full text-xs">
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {invoice.items.map((it, i) => (
                            <tr key={it.id}>
                                <td className="py-1.5">{it.item_name} <span className="text-slate-500">({Number(it.quantity)} {it.unit_of_measurement} @ {money(it.unit_price)})</span></td>
                                <td className="py-1.5 w-36"><input type="number" min="0" step="0.01" max={it.quantity} value={form.data.items[i]?.quantity ?? ''} onChange={(e) => setQty(i, e.target.value)} className={`${inputClass} w-full text-right font-mono`} placeholder="Qty returned" aria-label={`Return ${it.item_name}`} /></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            {Object.values(form.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
            <div className="flex justify-end"><button type="submit" disabled={form.processing} className={buttonClass}>Record credit note</button></div>
        </form>
    );
}

export default function Show({ invoice, overdue, canApprove, canPay }) {
    const today = new Date().toISOString().slice(0, 10);
    const pay = useForm({ amount: invoice.balance_due, payment_date: today, payment_method: 'Bank Transfer', bank_name: '', reference: '', notes: '' });

    const approve = () => {
        if (confirm(`Approve ${invoice.invoice_no}? ${money(invoice.net_payable)} ETB will be posted as payable to ${invoice.vendor?.name}.`)) {
            router.post(`/finance/payables/${invoice.id}/approve`, {}, { preserveScroll: true });
        }
    };
    const reject = () => {
        const reason = window.prompt(`Reason for rejecting ${invoice.invoice_no}?`);
        if (reason) router.post(`/finance/payables/${invoice.id}/reject`, { rejection_reason: reason }, { preserveScroll: true });
    };
    const submitPayment = (e) => {
        e.preventDefault();
        pay.post(`/finance/payables/${invoice.id}/payments`, { preserveScroll: true, onSuccess: () => pay.reset('reference', 'notes') });
    };

    return (
        <PayablesShell
            title={invoice.invoice_no}
            subtitle={`${invoice.vendor?.name} · supplier invoice ${invoice.vendor_invoice_no} · PO ${invoice.purchase_order?.po_no}`}
            actions={
                <div className="flex items-center gap-2">
                    <Link href="/finance/payables" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </Link>
                    {canApprove && (
                        <>
                            <button type="button" onClick={reject} className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/40">Reject</button>
                            <button type="button" onClick={approve} className={buttonClass}><CheckCircle2 className="w-4 h-4" /> Approve</button>
                        </>
                    )}
                </div>
            }
        >
            <div className="flex flex-wrap items-center gap-3 text-xs">
                <StatusBadge status={invoice.status} overdue={overdue} />
                <span className="text-slate-500">Entered by {person(invoice.submitter)}</span>
                {invoice.approver && <span className="text-slate-500">· approved by {person(invoice.approver)}</span>}
            </div>

            {invoice.status === 'pending_approval' && !canApprove && (
                <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-violet-50 dark:bg-violet-950/30 p-4 text-xs text-violet-800 dark:text-violet-200">
                    Waiting for an authorised approver other than the person who entered it.
                </div>
            )}
            {invoice.status === 'rejected' && (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 text-xs text-rose-800 dark:text-rose-200">
                    <strong>Rejected:</strong> {invoice.rejection_reason}
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className={`${cardClass} overflow-x-auto lg:col-span-2`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-4">Item</th>
                                <th className="text-right py-3 px-4">Qty</th>
                                <th className="text-right py-3 px-4">PO price</th>
                                <th className="text-right py-3 px-4">Invoice price</th>
                                <th className="text-right py-3 px-4">Line total</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {invoice.items.map((it) => (
                                <tr key={it.id}>
                                    <td className="py-2.5 px-4">{it.item_name} <span className="text-slate-500">({it.unit_of_measurement})</span></td>
                                    <td className="py-2.5 px-4 text-right font-mono">{Number(it.quantity)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono">{money(it.po_unit_price)}</td>
                                    <td className={`py-2.5 px-4 text-right font-mono ${Number(it.unit_price) !== Number(it.po_unit_price) ? 'text-amber-600 font-bold' : ''}`}>{money(it.unit_price)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(it.line_total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className={`${cardClass} p-4 text-xs space-y-1.5`}>
                    <Row label="Invoice date" value={invoice.invoice_date?.slice(0, 10)} />
                    <Row label="Due date" value={invoice.due_date?.slice(0, 10)} />
                    {invoice.project && <Row label="Project" value={invoice.project.name} />}
                    <div className="border-t border-slate-200 dark:border-slate-700 my-2" />
                    <Row label="Subtotal" value={money(invoice.subtotal)} />
                    {Number(invoice.price_variance) !== 0 && <Row label="of which price variance" value={money(invoice.price_variance)} />}
                    <Row label={`VAT ${Number(invoice.tax_rate)}%`} value={money(invoice.tax_amount)} />
                    <Row label="Invoice total" value={money(invoice.total_amount)} />
                    <Row label={`Withholding ${Number(invoice.withholding_rate)}%`} value={`−${money(invoice.withholding_amount)}`} />
                    <Row label="Net payable" value={money(invoice.net_payable)} strong />
                    <Row label="Paid" value={money(invoice.amount_paid)} />
                    {Number(invoice.credited_amount) > 0 && <Row label="Credit notes" value={`−${money(invoice.credited_amount)}`} />}
                    <Row label="Balance due" value={`${money(invoice.balance_due)} ETB`} strong />
                </div>
            </div>

            {canPay && (
                <form onSubmit={submitPayment} className={`${cardClass} p-4 space-y-3`}>
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">Record payment</h2>
                    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="block mb-1">Amount (ETB)</span>
                            <input type="number" min="0.01" step="0.01" max={invoice.balance_due} required value={pay.data.amount} onChange={(e) => pay.setData('amount', e.target.value)} className={`${inputClass} w-full font-mono`} />
                        </label>
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="block mb-1">Date</span>
                            <input type="date" max={today} required value={pay.data.payment_date} onChange={(e) => pay.setData('payment_date', e.target.value)} className={`${inputClass} w-full`} />
                        </label>
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="block mb-1">Method</span>
                            <select value={pay.data.payment_method} onChange={(e) => pay.setData('payment_method', e.target.value)} className={`${inputClass} w-full`}>
                                {['Bank Transfer', 'CPO', 'Cheque', 'Cash'].map((m) => <option key={m}>{m}</option>)}
                            </select>
                        </label>
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="block mb-1">Bank</span>
                            <input value={pay.data.bank_name} onChange={(e) => pay.setData('bank_name', e.target.value)} className={`${inputClass} w-full`} placeholder="CBE" />
                        </label>
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="block mb-1">Reference</span>
                            <input value={pay.data.reference} onChange={(e) => pay.setData('reference', e.target.value)} className={`${inputClass} w-full`} placeholder="Cheque / CPO / TT no." />
                        </label>
                        <div className="flex items-end">
                            <button type="submit" disabled={pay.processing} className={`${buttonClass} w-full`}>Pay</button>
                        </div>
                    </div>
                    {Object.values(pay.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(pay.errors).join(' ')}</p>}
                </form>
            )}

            {invoice.payments.length > 0 && (
                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-4">Payment</th>
                                <th className="text-left py-3 px-4">Date</th>
                                <th className="text-left py-3 px-4">Method</th>
                                <th className="text-left py-3 px-4">Paid by</th>
                                <th className="text-right py-3 px-4">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {invoice.payments.map((p) => (
                                <tr key={p.id}>
                                    <td className="py-2.5 px-4 font-mono">{p.payment_no}</td>
                                    <td className="py-2.5 px-4">{p.payment_date?.slice(0, 10)}</td>
                                    <td className="py-2.5 px-4">{[p.payment_method, p.bank_name, p.reference].filter(Boolean).join(' · ')}</td>
                                    <td className="py-2.5 px-4">{person(p.payer)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(p.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {invoice.credit_notes?.length > 0 && (
                <div className={`${cardClass} p-4 text-xs space-y-1`}>
                    <h2 className="text-sm font-black text-slate-900 dark:text-white mb-1">Credit notes</h2>
                    {invoice.credit_notes.map((n) => (
                        <div key={n.id} className="flex justify-between">
                            <span><span className="font-mono font-bold">{n.credit_note_no}</span> · {n.credit_date?.slice(0, 10)} · {n.type === 'goods_return' ? 'Goods returned' : 'Price allowance'} · {n.reason}</span>
                            <span className="font-mono">−{money(n.net_amount)}</span>
                        </div>
                    ))}
                </div>
            )}

            {canPay && <CreditNoteForm invoice={invoice} />}
        </PayablesShell>
    );
}
