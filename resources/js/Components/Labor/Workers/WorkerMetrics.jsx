import { Briefcase, CheckCircle2, DollarSign, Users } from 'lucide-react';

export default function WorkerMetrics({ stats }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Registered</span>
                    <Users className="w-4 h-4 text-amber-500" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {stats.total_workers}
                </div>
                <span className="text-[11px] text-slate-500">Casual site laborers</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active On Sites</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {stats.active_workers}
                </div>
                <span className="text-[11px] text-emerald-600/80">Available for site deployment</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Trades & Crafts</span>
                    <Briefcase className="w-4 h-4 text-blue-500" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                    {stats.total_trades}
                </div>
                <span className="text-[11px] text-slate-500">Skill specializations</span>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Avg Daily Wage</span>
                    <DollarSign className="w-4 h-4 text-indigo-500" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                    {Number(stats.avg_daily_rate).toLocaleString()} <span className="text-xs font-bold text-slate-400">ETB</span>
                </div>
                <span className="text-[11px] text-slate-500">Average standard rate</span>
            </div>
        </div>
    );
}
