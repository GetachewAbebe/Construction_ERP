import { Briefcase, DollarSign, FileCheck2, Shield } from 'lucide-react';

export default function SubcontractorMetrics({ totals }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
                    <Briefcase className="w-4 h-4 text-blue-500" />
                    <span>Trade Contracts</span>
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                    {totals.total_subcontractors || 0}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Specialty partners</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
                    <DollarSign className="w-4 h-4 text-emerald-500" />
                    <span>Contracted Sum</span>
                </div>
                <div className="text-xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                    ETB {((totals.total_contract_sum || 0) / 1000000).toFixed(2)}M
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Total commitment value</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
                    <FileCheck2 className="w-4 h-4 text-indigo-500" />
                    <span>Certified Works</span>
                </div>
                <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1 font-mono">
                    ETB {((totals.total_certified_gross || 0) / 1000).toFixed(1)}K
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Approved valuations</div>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold">
                    <Shield className="w-4 h-4 text-amber-500" />
                    <span>Retention Held</span>
                </div>
                <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
                    ETB {((totals.total_retention_held || 0) / 1000).toFixed(1)}K
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Security against defects</div>
            </div>
        </div>
    );
}
