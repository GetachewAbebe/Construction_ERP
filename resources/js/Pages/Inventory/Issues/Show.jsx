import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

function ReturnForm({ issue }) {
    const today = new Date().toISOString().slice(0, 10);
    const returnable = issue.items.filter((it) => Number(it.quantity) - Number(it.returned_quantity) > 0.0005);
    const form = useForm({
        return_date: today,
        returned_by_name: '',
        reason: '',
        items: returnable.map((it) => ({ material_issue_item_id: it.id, quantity: '' })),
    });
    if (returnable.length === 0) return null;
    const setQty = (i, v) => form.setData('items', form.data.items.map((l, idx) => (idx === i ? { ...l, quantity: v } : l)));

    return (
        <form onSubmit={(e) => { e.preventDefault(); form.post(`/inventory/issues/${issue.id}/returns`, { preserveScroll: true, onSuccess: () => form.reset() }); }} className={`${cardClass} p-4 space-y-3 print:hidden`}>
            <h2 className="text-sm font-black text-slate-900 dark:text-white">Return unused materials to store</h2>
            <div className="grid gap-3 sm:grid-cols-3">
                <input type="date" required max={today} min={issue.issue_date?.slice(0, 10)} value={form.data.return_date} onChange={(e) => form.setData('return_date', e.target.value)} className={inputClass} aria-label="Return date" />
                <input required value={form.data.returned_by_name} onChange={(e) => form.setData('returned_by_name', e.target.value)} className={inputClass} placeholder="Returned by (site person)" aria-label="Returned by" />
                <input value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} className={inputClass} placeholder="Reason, e.g. excess after casting" aria-label="Reason" />
            </div>
            <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {returnable.map((it, i) => (
                        <tr key={it.id}>
                            <td className="py-1.5">{it.item_name}</td>
                            <td className="py-1.5 text-right text-slate-500">up to {Number(it.quantity) - Number(it.returned_quantity)} {it.unit_of_measurement}</td>
                            <td className="py-1.5 w-36 pl-3"><input type="number" min="0" step="0.001" max={Number(it.quantity) - Number(it.returned_quantity)} value={form.data.items[i]?.quantity ?? ''} onChange={(e) => setQty(i, e.target.value)} className={`${inputClass} w-full text-right font-mono`} aria-label={`Return ${it.item_name}`} /></td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {Object.values(form.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
            <div className="flex justify-end"><button type="submit" disabled={form.processing} className={buttonClass}>Receive return</button></div>
        </form>
    );
}

export default function Show({ issue }) {
    const issuer = issue.issuer ? `${issue.issuer.first_name ?? ''} ${issue.issuer.last_name ?? ''}`.trim() : '—';

    return (
        <AuthenticatedLayout title={`Store Issue ${issue.issue_no}`} header="Inventory & Store">
            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between gap-3 print:hidden">
                    <Link href="/inventory/issues" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <ArrowLeft className="w-3.5 h-3.5" /> Back
                    </Link>
                    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-xs font-bold">
                        <Printer className="w-4 h-4" /> Print voucher
                    </button>
                </div>

                <div className={`${cardClass} p-6 space-y-6 print:border-none`}>
                    <div className="flex justify-between items-start border-b-2 border-blue-900 pb-4">
                        <div>
                            <h2 className="text-lg font-black text-blue-900 dark:text-blue-300">NATANEM ENGINEERING</h2>
                            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Store Issue Voucher</p>
                        </div>
                        <div className="text-right">
                            <div className="font-mono font-black text-lg text-slate-900 dark:text-white">{issue.issue_no}</div>
                            <div className="text-xs text-slate-500">{issue.issue_date?.slice(0, 10)}</div>
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <div><span className="text-slate-500">From store:</span> <strong>{issue.warehouse?.name}</strong></div>
                        <div><span className="text-slate-500">Charged to project:</span> <strong>{issue.project?.name}</strong></div>
                        <div><span className="text-slate-500">Received by:</span> <strong>{issue.issued_to}</strong></div>
                        <div><span className="text-slate-500">Issued by:</span> <strong>{issuer}</strong></div>
                        {issue.purpose && <div className="sm:col-span-2"><span className="text-slate-500">Purpose:</span> {issue.purpose}</div>}
                    </div>

                    <table className="w-full text-xs">
                        <thead className="border-y border-slate-200 dark:border-slate-700 text-slate-500 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-2">Item</th>
                                <th className="text-right py-2">Quantity</th>
                                <th className="text-right py-2">Unit cost</th>
                                <th className="text-right py-2">Value (ETB)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {issue.items.map((it) => (
                                <tr key={it.id}>
                                    <td className="py-2">{it.item_name}</td>
                                    <td className="py-2 text-right font-mono">{Number(it.quantity)} {it.unit_of_measurement}</td>
                                    <td className="py-2 text-right font-mono">{money(it.unit_cost)}</td>
                                    <td className="py-2 text-right font-mono tabular-nums">{money(it.value)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="font-black border-t-2 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white">
                            <tr>
                                <td colSpan={3} className="py-2">Total charged to project</td>
                                <td className="py-2 text-right font-mono tabular-nums">{money(issue.total_value)}</td>
                            </tr>
                        </tfoot>
                    </table>

                    <div className="grid grid-cols-3 gap-6 pt-10 text-center text-[10px] uppercase tracking-wider text-slate-500 font-bold">
                        <div className="border-t border-slate-300 pt-2">Storekeeper</div>
                        <div className="border-t border-slate-300 pt-2">Received by</div>
                        <div className="border-t border-slate-300 pt-2">Approved by</div>
                    </div>
                </div>
                {issue.returns?.length > 0 && (
                    <div className={`${cardClass} p-4 text-xs space-y-1 print:hidden`}>
                        <h2 className="text-sm font-black text-slate-900 dark:text-white mb-1">Returns</h2>
                        {issue.returns.map((r) => (
                            <div key={r.id} className="flex justify-between">
                                <span><span className="font-mono font-bold">{r.return_no}</span> · {r.return_date?.slice(0, 10)} · by {r.returned_by_name}{r.reason && ` · ${r.reason}`}</span>
                                <span className="font-mono">{money(r.total_value)} ETB credited</span>
                            </div>
                        ))}
                    </div>
                )}

                <ReturnForm issue={issue} />
            </div>
        </AuthenticatedLayout>
    );
}
