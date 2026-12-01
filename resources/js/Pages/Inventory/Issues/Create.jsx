import { useForm } from '@inertiajs/react';
import { PackageMinus, Plus, Trash2, AlertTriangle } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';
import CostCodeSelect from '@/Components/Projects/CostCodeSelect';

export default function Create({ warehouses, projects, items, costCodes = [] }) {
    const today = new Date().toISOString().slice(0, 10);
    const { data, setData, post, processing, errors } = useForm({
        warehouse_id: '',
        project_id: '',
        project_cost_code_id: '',
        issue_date: today,
        issued_to: '',
        purpose: '',
        items: [{ inventory_item_id: '', quantity: '' }],
    });

    const stock = items.filter((i) => String(i.warehouse_id) === String(data.warehouse_id));
    const chooseWarehouse = (id) => {
        const w = warehouses.find((x) => String(x.id) === String(id));
        setData((d) => ({ ...d, warehouse_id: id, project_id: w?.project_id ?? d.project_id, items: [{ inventory_item_id: '', quantity: '' }] }));
    };
    const setLine = (i, key, value) => setData('items', data.items.map((l, idx) => (idx === i ? { ...l, [key]: value } : l)));

    const lines = data.items.map((l) => {
        const it = stock.find((s) => String(s.id) === String(l.inventory_item_id));
        const q = Number(l.quantity || 0);
        return { it, q, over: it ? q > Number(it.quantity) : false, value: it ? q * Number(it.unit_cost) : 0 };
    });
    const total = lines.reduce((s, l) => s + l.value, 0);
    const anyUncosted = lines.some((l) => l.it && Number(l.it.unit_cost) <= 0);
    const valid = lines.every((l) => l.it && l.q > 0 && !l.over);

    const submit = (e) => {
        e.preventDefault();
        post('/inventory/issues');
    };

    return (
        <AuthenticatedLayout title="Issue Materials" header="Inventory & Store">
            <form onSubmit={submit} className="max-w-5xl mx-auto space-y-5">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                        <PackageMinus className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Store Issue Voucher
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Materials leave the store and are charged to the project at moving-average cost.</p>
                </div>

                <div className={`${cardClass} p-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4`}>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">From warehouse</span>
                        <select required value={data.warehouse_id} onChange={(e) => chooseWarehouse(e.target.value)} className={`${inputClass} w-full`}>
                            <option value="">Select</option>
                            {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                        </select>
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Charge to project</span>
                        <select required value={data.project_id} onChange={(e) => setData('project_id', e.target.value)} className={`${inputClass} w-full`}>
                            <option value="">Select</option>
                            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </label>
                    <CostCodeSelect costCodes={costCodes} projectId={data.project_id} value={data.project_cost_code_id} onChange={(v) => setData('project_cost_code_id', v)} error={errors.project_cost_code_id} labelClassName="block mb-1 text-xs font-bold text-slate-600 dark:text-slate-300" className={`${inputClass} w-full`} />
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Issue date</span>
                        <input type="date" required max={today} value={data.issue_date} onChange={(e) => setData('issue_date', e.target.value)} className={`${inputClass} w-full`} />
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                        <span className="block mb-1">Received by</span>
                        <input required value={data.issued_to} onChange={(e) => setData('issued_to', e.target.value)} className={`${inputClass} w-full`} placeholder="Foreman / site engineer" />
                    </label>
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2 lg:col-span-4">
                        <span className="block mb-1">Purpose</span>
                        <input value={data.purpose} onChange={(e) => setData('purpose', e.target.value)} className={`${inputClass} w-full`} placeholder="e.g. Slab casting, level 3" />
                    </label>
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-3">Item</th>
                                <th className="text-right py-3 px-3">On hand</th>
                                <th className="text-right py-3 px-3 w-36">Quantity</th>
                                <th className="text-right py-3 px-3">Unit cost</th>
                                <th className="text-right py-3 px-3">Value</th>
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {data.items.map((line, i) => {
                                const l = lines[i];
                                return (
                                    <tr key={i}>
                                        <td className="py-2 px-3">
                                            <select required disabled={!data.warehouse_id} value={line.inventory_item_id} onChange={(e) => setLine(i, 'inventory_item_id', e.target.value)} className={`${inputClass} w-full min-w-52`}>
                                                <option value="">{data.warehouse_id ? 'Select item' : 'Choose a warehouse first'}</option>
                                                {stock.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.item_no})</option>)}
                                            </select>
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono">{l.it ? `${Number(l.it.quantity)} ${l.it.unit_of_measurement}` : '—'}</td>
                                        <td className="py-2 px-3">
                                            <input type="number" min="0.001" step="0.001" required value={line.quantity} onChange={(e) => setLine(i, 'quantity', e.target.value)} className={`${inputClass} w-full text-right font-mono ${l.over ? 'border-rose-400' : ''}`} />
                                        </td>
                                        <td className="py-2 px-3 text-right font-mono">{l.it ? (Number(l.it.unit_cost) > 0 ? money(l.it.unit_cost) : <span className="text-amber-600">not costed</span>) : '—'}</td>
                                        <td className="py-2 px-3 text-right font-mono tabular-nums">{money(l.value)}</td>
                                        <td className="py-2 px-2">
                                            {data.items.length > 1 && (
                                                <button type="button" aria-label="Remove line" onClick={() => setData('items', data.items.filter((_, idx) => idx !== i))} className="p-1.5 text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot className="font-black text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                            <tr>
                                <td colSpan={4} className="py-3 px-3">
                                    <button type="button" onClick={() => setData('items', [...data.items, { inventory_item_id: '', quantity: '' }])} className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-bold"><Plus className="w-4 h-4" /> Add line</button>
                                </td>
                                <td className="py-3 px-3 text-right font-mono tabular-nums">{money(total)} ETB</td>
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </div>

                {lines.some((l) => l.over) && <p className="text-xs text-rose-600 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> A quantity is more than is on hand in this warehouse.</p>}
                {anyUncosted && <p className="text-xs text-amber-600 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Some items have no cost yet; they will be issued at zero value. Set their opening cost first if possible.</p>}
                {Object.values(errors).length > 0 && <ul className="text-xs text-rose-600 list-disc pl-5">{Object.entries(errors).map(([k, m]) => <li key={k}>{m}</li>)}</ul>}

                <div className="flex justify-end">
                    <button type="submit" disabled={processing || !valid} className={buttonClass}>Issue materials</button>
                </div>
            </form>
        </AuthenticatedLayout>
    );
}
