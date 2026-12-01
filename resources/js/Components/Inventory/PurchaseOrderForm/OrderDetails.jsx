import CostCodeSelect from '@/Components/Projects/CostCodeSelect';

export default function OrderDetails({ costCodes, data, errors, handleVendorChange, projects, setData, vendors }) {
    return (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Vendor & Delivery Terms
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                        Supplier / Vendor <span className="text-rose-500">*</span>
                    </label>
                    <select
                        required
                        value={data.vendor_id}
                        onChange={(e) => handleVendorChange(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                    >
                        <option value="">-- Select Vendor --</option>
                        {vendors.map((v) => (
                            <option key={v.id} value={v.id}>
                                {v.name} ({v.code})
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                        Project Site Destination
                    </label>
                    <select
                        value={data.project_id}
                        onChange={(e) => setData('project_id', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        <option value="">Central Store / Overhead</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>{p.name} ({p.location || 'Site'})</option>
                        ))}
                    </select>
                </div>

                <CostCodeSelect
                    costCodes={costCodes}
                    projectId={data.project_id}
                    value={data.project_cost_code_id}
                    onChange={(v) => setData('project_cost_code_id', v)}
                    error={errors.project_cost_code_id}
                    labelClassName="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider"
                />

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                        Order Date <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="date"
                        required
                        value={data.order_date}
                        onChange={(e) => setData('order_date', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                        Delivery Due Date
                    </label>
                    <input
                        type="date"
                        value={data.delivery_due_date}
                        onChange={(e) => setData('delivery_due_date', e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                        Jobsite Delivery Address / Gate
                    </label>
                    <input
                        type="text"
                        value={data.delivery_site}
                        onChange={(e) => setData('delivery_site', e.target.value)}
                        placeholder="e.g. Bole Site Main Gate, Addis Ababa"
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>

                <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
                        Payment Terms
                    </label>
                    <input
                        type="text"
                        value={data.payment_terms}
                        onChange={(e) => setData('payment_terms', e.target.value)}
                        placeholder="e.g. 100% on delivery, 30 days credit..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                </div>
            </div>
        </div>
    );
}
