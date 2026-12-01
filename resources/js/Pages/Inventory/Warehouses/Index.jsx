import { useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Warehouse as WarehouseIcon, ArrowRightLeft } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

function TransferForm({ warehouses }) {
    const [items, setItems] = useState([]);
    const form = useForm({ from_warehouse_id: '', inventory_item_id: '', to_warehouse_id: '', quantity: '', remarks: '' });

    const loadItems = async (warehouseId) => {
        form.setData((d) => ({ ...d, from_warehouse_id: warehouseId, inventory_item_id: '' }));
        if (!warehouseId) return setItems([]);
        const res = await fetch(`/inventory/warehouses/${warehouseId}/stock`, { headers: { Accept: 'application/json' } });
        setItems(res.ok ? await res.json() : []);
    };

    const selected = items.find((i) => String(i.id) === String(form.data.inventory_item_id));
    const submit = (e) => {
        e.preventDefault();
        form.post('/inventory/transfers', { preserveScroll: true, onSuccess: () => { form.reset(); setItems([]); } });
    };

    return (
        <form onSubmit={submit} className={`${cardClass} p-4 space-y-3`}>
            <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2"><ArrowRightLeft className="w-4 h-4 text-indigo-500" /> Transfer stock between warehouses</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <select required value={form.data.from_warehouse_id} onChange={(e) => loadItems(e.target.value)} className={inputClass} aria-label="From warehouse">
                    <option value="">From warehouse</option>
                    {warehouses.filter((w) => w.is_active).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <select required value={form.data.inventory_item_id} onChange={(e) => form.setData('inventory_item_id', e.target.value)} className={inputClass} aria-label="Item">
                    <option value="">Item</option>
                    {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({Number(i.quantity)} {i.unit_of_measurement})</option>)}
                </select>
                <select required value={form.data.to_warehouse_id} onChange={(e) => form.setData('to_warehouse_id', e.target.value)} className={inputClass} aria-label="To warehouse">
                    <option value="">To warehouse</option>
                    {warehouses.filter((w) => w.is_active && String(w.id) !== String(form.data.from_warehouse_id)).map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
                <input type="number" min="0.001" step="0.001" max={selected?.quantity} required placeholder={selected ? `Max ${Number(selected.quantity)}` : 'Quantity'} value={form.data.quantity} onChange={(e) => form.setData('quantity', e.target.value)} className={`${inputClass} font-mono`} />
                <button type="submit" disabled={form.processing} className={buttonClass}>Transfer</button>
            </div>
            <input value={form.data.remarks} onChange={(e) => form.setData('remarks', e.target.value)} className={`${inputClass} w-full`} placeholder="Remarks (truck plate, driver, waybill no.)" />
            {Object.values(form.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
        </form>
    );
}

function WarehouseRow({ w, projects }) {
    const [editing, setEditing] = useState(false);
    const form = useForm({ code: w.code, name: w.name, location: w.location ?? '', project_id: w.project_id ?? '', keeper_name: w.keeper_name ?? '', is_active: w.is_active });

    if (editing) {
        return (
            <tr className="bg-indigo-50/40 dark:bg-indigo-950/20">
                <td className="py-2 px-3"><input value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} className={`${inputClass} w-24 font-mono`} /></td>
                <td className="py-2 px-3"><input value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} className={`${inputClass} w-full`} /></td>
                <td className="py-2 px-3">
                    <select value={form.data.project_id} onChange={(e) => form.setData('project_id', e.target.value)} className={inputClass}>
                        <option value="">Central (no project)</option>
                        {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </td>
                <td className="py-2 px-3"><input value={form.data.keeper_name} onChange={(e) => form.setData('keeper_name', e.target.value)} className={`${inputClass} w-full`} placeholder="Storekeeper" /></td>
                <td className="py-2 px-3" colSpan={2}>
                    <label className="inline-flex items-center gap-1.5 text-xs"><input type="checkbox" checked={form.data.is_active} onChange={(e) => form.setData('is_active', e.target.checked)} /> Active</label>
                </td>
                <td className="py-2 px-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => form.put(`/inventory/warehouses/${w.id}`, { preserveScroll: true, onSuccess: () => setEditing(false) })} className={buttonClass}>Save</button>
                    <button type="button" onClick={() => setEditing(false)} className="ml-2 text-xs text-slate-500">Cancel</button>
                </td>
            </tr>
        );
    }

    return (
        <tr className={w.is_active ? '' : 'opacity-50'}>
            <td className="py-2.5 px-3 font-mono font-bold">{w.code}</td>
            <td className="py-2.5 px-3">{w.name}{w.location && <span className="text-slate-500"> · {w.location}</span>}</td>
            <td className="py-2.5 px-3">{w.project?.name ?? <span className="text-slate-500">Central</span>}</td>
            <td className="py-2.5 px-3">{w.keeper_name ?? '—'}</td>
            <td className="py-2.5 px-3 text-right font-mono">{w.stocked_items_count}</td>
            <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(w.stock_value)}</td>
            <td className="py-2.5 px-3 text-right"><button type="button" onClick={() => setEditing(true)} className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Edit</button></td>
        </tr>
    );
}

export default function Index({ warehouses, projects }) {
    const create = useForm({ code: '', name: '', location: '', project_id: '', keeper_name: '' });

    return (
        <AuthenticatedLayout title="Warehouses" header="Inventory & Store">
            <div className="space-y-6">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                        <WarehouseIcon className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Warehouses & Site Stores
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Central yards and project site stores. Stock value is on hand at moving-average cost.</p>
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-3">Code</th>
                                <th className="text-left py-3 px-3">Name</th>
                                <th className="text-left py-3 px-3">Project</th>
                                <th className="text-left py-3 px-3">Storekeeper</th>
                                <th className="text-right py-3 px-3">Items stocked</th>
                                <th className="text-right py-3 px-3">Stock value (ETB)</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {warehouses.map((w) => <WarehouseRow key={w.id} w={w} projects={projects} />)}
                        </tbody>
                    </table>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); create.post('/inventory/warehouses', { preserveScroll: true, onSuccess: () => create.reset() }); }} className={`${cardClass} p-4 flex flex-wrap items-end gap-3`}>
                    <input required value={create.data.code} onChange={(e) => create.setData('code', e.target.value)} className={`${inputClass} w-28 font-mono`} placeholder="Code" aria-label="Code" />
                    <input required value={create.data.name} onChange={(e) => create.setData('name', e.target.value)} className={`${inputClass} flex-1 min-w-40`} placeholder="Name, e.g. Bole Site Store" aria-label="Name" />
                    <select value={create.data.project_id} onChange={(e) => create.setData('project_id', e.target.value)} className={inputClass} aria-label="Project">
                        <option value="">Central (no project)</option>
                        {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <input value={create.data.keeper_name} onChange={(e) => create.setData('keeper_name', e.target.value)} className={inputClass} placeholder="Storekeeper" aria-label="Storekeeper" />
                    <button type="submit" disabled={create.processing} className={buttonClass}>Add warehouse</button>
                    {Object.values(create.errors).length > 0 && <p className="w-full text-xs text-rose-600">{Object.values(create.errors).join(' ')}</p>}
                </form>

                <TransferForm warehouses={warehouses} />
            </div>
        </AuthenticatedLayout>
    );
}
