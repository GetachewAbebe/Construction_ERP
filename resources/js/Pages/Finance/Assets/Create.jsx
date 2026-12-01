import { useForm } from '@inertiajs/react';
import { Building } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const VIA = {
    opening: 'Already owned at go-live (opening balance)',
    bank: 'Purchased, paid from bank',
    cash: 'Purchased, paid in cash',
    inventory: 'Move from inventory (e.g. machinery entered as stock)',
};

export default function Create({ categories, projects, equipment, stockItems }) {
    const today = new Date().toISOString().slice(0, 10);
    const { data, setData, post, processing, errors } = useForm({
        name: '', category: 'heavy_equipment', serial_number: '', description: '', equipment_id: '', project_id: '',
        acquired_via: 'opening', inventory_item_id: '', acquisition_date: today, cost: '', residual_value: '',
        useful_life_months: 60, opening_accumulated_depreciation: '',
    });
    const stockItem = stockItems.find((i) => String(i.id) === String(data.inventory_item_id));
    const usesStockCost = data.acquired_via === 'inventory' && stockItem && Number(stockItem.unit_cost) > 0;
    const cost = usesStockCost ? Number(stockItem.unit_cost) : Number(data.cost || 0);
    const monthly = data.useful_life_months > 0 ? (cost - Number(data.residual_value || 0)) / data.useful_life_months : 0;
    const label = 'text-xs font-bold text-slate-600 dark:text-slate-300';

    return (
        <AuthenticatedLayout title="Register Fixed Asset" header="Finance & Commercial">
            <form onSubmit={(e) => { e.preventDefault(); post('/finance/assets'); }} className="max-w-4xl mx-auto space-y-5">
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <Building className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Register Fixed Asset
                </h1>

                <div className={`${cardClass} p-4 grid gap-4 sm:grid-cols-2`}>
                    <label className={`${label} sm:col-span-2`}><span className="block mb-1">How was it acquired?</span>
                        <select value={data.acquired_via} onChange={(e) => setData('acquired_via', e.target.value)} className={`${inputClass} w-full`}>
                            {Object.entries(VIA).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </label>
                    {data.acquired_via === 'inventory' && (
                        <label className={`${label} sm:col-span-2`}><span className="block mb-1">Stock item</span>
                            <select required value={data.inventory_item_id} onChange={(e) => {
                                const it = stockItems.find((i) => String(i.id) === e.target.value);
                                setData((d) => ({ ...d, inventory_item_id: e.target.value, name: d.name || it?.name || '' }));
                            }} className={`${inputClass} w-full`}>
                                <option value="">Select</option>
                                {stockItems.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.store_location}) {Number(i.unit_cost) > 0 ? `@ ${money(i.unit_cost)}` : '· not costed'}</option>)}
                            </select>
                            <span className="block mt-1 font-normal text-slate-500">One unit leaves stock. {stockItem && (usesStockCost ? 'Its stock value becomes the asset cost.' : 'It has no stock value, so enter its cost below (posted as an opening balance).')}</span>
                        </label>
                    )}
                    <label className={label}><span className="block mb-1">Name</span><input required value={data.name} onChange={(e) => setData('name', e.target.value)} className={`${inputClass} w-full`} /></label>
                    <label className={label}><span className="block mb-1">Category</span>
                        <select value={data.category} onChange={(e) => setData('category', e.target.value)} className={`${inputClass} w-full`}>
                            {Object.entries(categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </label>
                    <label className={label}><span className="block mb-1">Serial / chassis no.</span><input value={data.serial_number} onChange={(e) => setData('serial_number', e.target.value)} className={`${inputClass} w-full`} /></label>
                    <label className={label}><span className="block mb-1">Fleet record (optional)</span>
                        <select value={data.equipment_id} onChange={(e) => setData('equipment_id', e.target.value)} className={`${inputClass} w-full`}>
                            <option value="">None</option>
                            {equipment.map((q) => <option key={q.id} value={q.id}>{q.name} {q.plate_number && `(${q.plate_number})`}</option>)}
                        </select>
                    </label>
                    <label className={label}><span className="block mb-1">Project charged with depreciation</span>
                        <select value={data.project_id} onChange={(e) => setData('project_id', e.target.value)} className={`${inputClass} w-full`}>
                            <option value="">Head office / overhead</option>
                            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                    </label>
                    <label className={label}><span className="block mb-1">Acquisition date</span><input type="date" required max={today} value={data.acquisition_date} onChange={(e) => setData('acquisition_date', e.target.value)} className={`${inputClass} w-full`} /></label>
                </div>

                <div className={`${cardClass} p-4 grid gap-4 sm:grid-cols-4`}>
                    <label className={label}><span className="block mb-1">Cost (ETB)</span>
                        <input type="number" min="0" step="0.01" required={!usesStockCost} disabled={usesStockCost} value={usesStockCost ? stockItem.unit_cost : data.cost} onChange={(e) => setData('cost', e.target.value)} className={`${inputClass} w-full font-mono`} />
                    </label>
                    <label className={label}><span className="block mb-1">Residual value</span><input type="number" min="0" step="0.01" value={data.residual_value} onChange={(e) => setData('residual_value', e.target.value)} className={`${inputClass} w-full font-mono`} /></label>
                    <label className={label}><span className="block mb-1">Useful life (months)</span><input type="number" min="1" max="600" required value={data.useful_life_months} onChange={(e) => setData('useful_life_months', e.target.value)} className={`${inputClass} w-full font-mono`} /></label>
                    {data.acquired_via === 'opening' && (
                        <label className={label}><span className="block mb-1">Depreciation to date</span><input type="number" min="0" step="0.01" value={data.opening_accumulated_depreciation} onChange={(e) => setData('opening_accumulated_depreciation', e.target.value)} className={`${inputClass} w-full font-mono`} /></label>
                    )}
                    <p className="sm:col-span-4 text-xs text-slate-500">Straight-line depreciation: <strong className="font-mono">{money(Math.max(0, monthly))} ETB / month</strong>.</p>
                </div>

                {Object.values(errors).length > 0 && <ul className="text-xs text-rose-600 list-disc pl-5">{Object.entries(errors).map(([k, m]) => <li key={k}>{m}</li>)}</ul>}
                <div className="flex justify-end"><button type="submit" disabled={processing} className={buttonClass}>Register asset</button></div>
            </form>
        </AuthenticatedLayout>
    );
}
