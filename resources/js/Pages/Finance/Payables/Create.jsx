import { useMemo } from 'react';
import { useForm } from '@inertiajs/react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import PayablesShell from '@/Components/Payables/PayablesShell';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const round2 = (v) => Math.round(Number(v || 0) * 100) / 100;
const addDays = (date, days) => {
    const d = new Date(`${date}T00:00:00`);
    d.setDate(d.getDate() + Number(days || 0));
    return d.toISOString().slice(0, 10);
};

export default function Create({ orders, selectedOrderId, config }) {
    const today = new Date().toISOString().slice(0, 10);
    const initialOrder = orders.find((o) => o.id === selectedOrderId);

    const linesFor = (order) => (order ? order.items.map((it) => ({
        purchase_order_item_id: it.id,
        quantity: it.invoiceable_quantity,
        unit_price: it.unit_price,
    })) : []);

    const { data, setData, post, processing, errors } = useForm({
        purchase_order_id: initialOrder?.id ?? '',
        vendor_invoice_no: '',
        invoice_date: today,
        due_date: initialOrder ? addDays(today, initialOrder.payment_days) : '',
        tax_rate: initialOrder?.tax_rate ?? 15,
        withholding_rate: '',
        notes: '',
        items: linesFor(initialOrder),
    });

    const order = orders.find((o) => String(o.id) === String(data.purchase_order_id));

    const chooseOrder = (id) => {
        const o = orders.find((x) => String(x.id) === String(id));
        setData((d) => ({
            ...d,
            purchase_order_id: id,
            tax_rate: o?.tax_rate ?? 15,
            due_date: o ? addDays(d.invoice_date, o.payment_days) : '',
            items: linesFor(o),
        }));
    };

    const setLine = (i, key, value) => setData('items', data.items.map((l, idx) => (idx === i ? { ...l, [key]: value } : l)));

    const calc = useMemo(() => {
        if (!order) return null;
        let subtotal = 0;
        const checks = data.items.map((line, i) => {
            const it = order.items[i];
            const qty = Number(line.quantity || 0);
            const price = Number(line.unit_price || 0);
            const allowed = round2((it.unit_price * config.price_tolerance_percent) / 100);
            const qtyOk = qty <= it.invoiceable_quantity + 0.001;
            const priceOk = Math.abs(price - it.unit_price) <= allowed + 0.001;
            subtotal += round2(qty * price);
            return { qtyOk, priceOk, variance: round2(qty * price) - round2(qty * it.unit_price) };
        });
        subtotal = round2(subtotal);
        const tax = round2((subtotal * Number(data.tax_rate || 0)) / 100);
        const whtRate = data.withholding_rate === '' ? (subtotal >= config.withholding_threshold ? config.withholding_rate : 0) : Number(data.withholding_rate);
        const wht = round2((subtotal * whtRate) / 100);
        return { checks, subtotal, tax, total: round2(subtotal + tax), whtRate, wht, net: round2(subtotal + tax - wht), matched: checks.every((c) => c.qtyOk && c.priceOk) };
    }, [order, data.items, data.tax_rate, data.withholding_rate, config]);

    const submit = (e) => {
        e.preventDefault();
        post('/finance/payables');
    };

    const errorList = Object.entries(errors);

    return (
        <PayablesShell title="Record Supplier Invoice" subtitle={`Three-way match: quantity up to what was received and not yet billed; price within ${config.price_tolerance_percent}% of the PO.`}>
            <form onSubmit={submit} className="space-y-5">
                <div className={`${cardClass} p-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">
                        <span className="block mb-1">Purchase order (with goods received, not yet invoiced)</span>
                        <select required value={data.purchase_order_id} onChange={(e) => chooseOrder(e.target.value)} className={`${inputClass} w-full`}>
                            <option value="">Select a PO</option>
                            {orders.map((o) => (
                                <option key={o.id} value={o.id}>{o.po_no} · {o.vendor?.name}{o.project ? ` · ${o.project.name}` : ''}</option>
                            ))}
                        </select>
                        {orders.length === 0 && <span className="block mt-1 font-normal text-slate-500">No POs have received goods waiting to be invoiced.</span>}
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Supplier's invoice number</span>
                        <input required value={data.vendor_invoice_no} onChange={(e) => setData('vendor_invoice_no', e.target.value)} className={`${inputClass} w-full font-mono`} placeholder="e.g. 000457" />
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Invoice date</span>
                        <input type="date" required max={today} value={data.invoice_date} onChange={(e) => setData((d) => ({ ...d, invoice_date: e.target.value, due_date: order ? addDays(e.target.value, order.payment_days) : d.due_date }))} className={`${inputClass} w-full`} />
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Due date {order?.vendor?.payment_terms && <span className="font-normal text-slate-500">({order.vendor.payment_terms})</span>}</span>
                        <input type="date" value={data.due_date} onChange={(e) => setData('due_date', e.target.value)} className={`${inputClass} w-full`} />
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">VAT %</span>
                        <input type="number" min="0" max="100" step="0.01" value={data.tax_rate} onChange={(e) => setData('tax_rate', e.target.value)} className={`${inputClass} w-full`} />
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Withholding %</span>
                        <input type="number" min="0" max="100" step="0.01" value={data.withholding_rate} placeholder={`Auto (${calc ? calc.whtRate : config.withholding_rate}%)`} onChange={(e) => setData('withholding_rate', e.target.value)} className={`${inputClass} w-full`} />
                    </label>
                </div>

                {order && (
                    <div className={`${cardClass} overflow-x-auto`}>
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                <tr>
                                    <th className="text-left py-3 px-3">Item</th>
                                    <th className="text-right py-3 px-3">Received, not billed</th>
                                    <th className="text-right py-3 px-3 w-32">Invoiced qty</th>
                                    <th className="text-right py-3 px-3">PO price</th>
                                    <th className="text-right py-3 px-3 w-36">Invoice price</th>
                                    <th className="text-right py-3 px-3">Line total</th>
                                    <th className="text-left py-3 px-3">Match</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                                {order.items.map((it, i) => {
                                    const line = data.items[i] ?? {};
                                    const check = calc?.checks[i];
                                    return (
                                        <tr key={it.id}>
                                            <td className="py-2 px-3">{it.item_name} <span className="text-slate-500">({it.unit_of_measurement})</span></td>
                                            <td className="py-2 px-3 text-right font-mono">{it.invoiceable_quantity}</td>
                                            <td className="py-2 px-3">
                                                <input type="number" min="0" step="0.01" value={line.quantity} onChange={(e) => setLine(i, 'quantity', e.target.value)} className={`${inputClass} w-full text-right font-mono`} />
                                            </td>
                                            <td className="py-2 px-3 text-right font-mono">{money(it.unit_price)}</td>
                                            <td className="py-2 px-3">
                                                <input type="number" min="0" step="0.01" value={line.unit_price} onChange={(e) => setLine(i, 'unit_price', e.target.value)} className={`${inputClass} w-full text-right font-mono`} />
                                            </td>
                                            <td className="py-2 px-3 text-right font-mono tabular-nums">{money(round2(Number(line.quantity || 0) * Number(line.unit_price || 0)))}</td>
                                            <td className="py-2 px-3">
                                                {check && (check.qtyOk && check.priceOk ? (
                                                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold"><CheckCircle2 className="w-3.5 h-3.5" /> Matched{check.variance !== 0 && ` (${check.variance > 0 ? '+' : ''}${money(check.variance)})`}</span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-rose-600 font-bold"><AlertTriangle className="w-3.5 h-3.5" /> {!check.qtyOk ? 'Over received qty' : 'Price outside tolerance'}</span>
                                                ))}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {calc && (
                    <div className={`${cardClass} p-4 ml-auto max-w-sm text-xs space-y-1.5`}>
                        <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">{money(calc.subtotal)}</span></div>
                        <div className="flex justify-between"><span>VAT {data.tax_rate}%</span><span className="font-mono">{money(calc.tax)}</span></div>
                        <div className="flex justify-between font-bold"><span>Invoice total</span><span className="font-mono">{money(calc.total)}</span></div>
                        <div className="flex justify-between text-slate-500"><span>Less withholding {calc.whtRate}%</span><span className="font-mono">−{money(calc.wht)}</span></div>
                        <div className="flex justify-between font-black text-sm border-t border-slate-200 dark:border-slate-700 pt-1.5"><span>Net payable to supplier</span><span className="font-mono">{money(calc.net)} ETB</span></div>
                    </div>
                )}

                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span className="block mb-1">Notes</span>
                    <textarea rows={2} value={data.notes} onChange={(e) => setData('notes', e.target.value)} className={`${inputClass} w-full`} />
                </label>

                {errorList.length > 0 && (
                    <ul className="text-xs text-rose-600 list-disc pl-5">{errorList.map(([k, m]) => <li key={k}>{m}</li>)}</ul>
                )}

                <div className="flex justify-end">
                    <button type="submit" disabled={processing || !calc || !calc.matched || calc.subtotal <= 0} className={buttonClass}>Submit for approval</button>
                </div>
            </form>
        </PayablesShell>
    );
}
