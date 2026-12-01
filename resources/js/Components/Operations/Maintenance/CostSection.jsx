import { DollarSign } from 'lucide-react';

export default function CostSection({ data, externalTotal, grandTotal, laborTotal, partsTotal, setData }) {
    return (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                Labor & External Costs
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Internal Mechanic Labor Cost (ETB)
                    </label>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={data.labor_cost}
                        onChange={(e) => setData('labor_cost', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    />
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        External Machine Shop / Specialist (ETB)
                    </label>
                    <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="e.g. Lathe / calibration cost"
                        value={data.external_cost}
                        onChange={(e) => setData('external_cost', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    />
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                    <span className="text-[11px] text-slate-500 block">Total Work Order Cost:</span>
                    <span className="text-xl font-black text-amber-600 dark:text-amber-400">
                        {grandTotal.toLocaleString()} ETB
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                        Parts: {partsTotal.toLocaleString()} | Labor: {laborTotal.toLocaleString()} | Ext: {externalTotal.toLocaleString()}
                    </span>
                </div>
            </div>
        </div>
    );
}
