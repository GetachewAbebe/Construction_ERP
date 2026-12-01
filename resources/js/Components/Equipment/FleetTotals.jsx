import { router } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';

export default function FleetTotals({ basePath, projectFilter, search, setStatusFilter, statusFilter, totals }) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Total Fleet</span>
                <div className="text-xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                    {totals.total || 0}
                </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Operational</span>
                <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
                    {totals.operational || 0}
                </div>
            </div>
            <button
                type="button"
                onClick={() => {
                    const next = statusFilter === 'service_due' ? '' : 'service_due';
                    setStatusFilter(next);
                    router.get(basePath, {
                        q: search,
                        status: next,
                        project_id: projectFilter,
                    }, { preserveState: true, preserveScroll: true });
                }}
                className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    statusFilter === 'service_due'
                        ? 'border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20'
                        : 'border-orange-200 dark:border-orange-900/40 bg-orange-50/40 dark:bg-orange-950/20 hover:border-orange-300'
                }`}
            >
                <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider block">Service Due Soon</span>
                <div className="text-xl font-black text-orange-700 dark:text-orange-300 mt-1 font-mono flex items-center justify-between">
                    <span>{totals.service_due || 0}</span>
                    {(totals.service_due || 0) > 0 && (
                        <AlertTriangle className="w-4 h-4 text-orange-500 animate-pulse" />
                    )}
                </div>
            </button>
            <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50/40 dark:bg-amber-950/20 p-4">
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">Maintenance</span>
                <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1 font-mono">
                    {totals.maintenance || 0}
                </div>
            </div>
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 p-4">
                <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">Breakdowns</span>
                <div className="text-xl font-black text-rose-700 dark:text-rose-300 mt-1 font-mono">
                    {totals.breakdown || 0}
                </div>
            </div>
        </div>
    );
}
