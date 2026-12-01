import { AlertTriangle, DollarSign, Flag, TrendingUp } from 'lucide-react';

export default function PerformanceKpis({
    approvedSpent,
    budget,
    consumptionPct,
    milestoneSummary,
    physicalProgress,
    progressVariance,
}) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Physical WBS Progress */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Physical Progress (WBS)
                    </span>
                    <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                        <Flag className="w-4 h-4" />
                    </span>
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-black text-slate-900 dark:text-white font-mono">
                        {physicalProgress}%
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                        of weighted scope
                    </span>
                </div>
                <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className="h-full rounded-full bg-blue-900 dark:bg-blue-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, physicalProgress)}%` }}
                    />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-medium">
                    <span>{milestoneSummary.completed} of {milestoneSummary.total} completed</span>
                    {milestoneSummary.delayed > 0 && (
                        <span className="text-rose-500 font-bold flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> {milestoneSummary.delayed} delayed
                        </span>
                    )}
                </div>
            </div>

            {/* 2. Capital Absorption & Budget */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Capital Absorption (Financial)
                    </span>
                    <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                        <DollarSign className="w-4 h-4" />
                    </span>
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-3xl font-black text-slate-900 dark:text-white font-mono">
                        {consumptionPct}%
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                        of authorized funds
                    </span>
                </div>
                <div className="mt-3 h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                        className={`h-full rounded-full transition-all duration-500 ${
                            consumptionPct > 90 ? 'bg-rose-500' : consumptionPct > 70 ? 'bg-amber-500' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${consumptionPct}%` }}
                    />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 font-medium">
                    <span>Spent: ETB {approvedSpent.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                    <span>Budget: ETB {budget.toLocaleString(undefined, { minimumFractionDigits: 0 })}</span>
                </div>
            </div>

            {/* 3. Earned Value & Schedule Variance */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Project Earned Value Health
                    </span>
                    <span className={`p-1.5 rounded-lg ${
                        progressVariance >= 0
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
                    }`}>
                        <TrendingUp className="w-4 h-4" />
                    </span>
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                    <span className={`text-3xl font-black font-mono ${
                        progressVariance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                        {progressVariance > 0 ? `+${progressVariance}%` : `${progressVariance}%`}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                        physical vs financial variance
                    </span>
                </div>
                <div className="mt-4 text-xs text-slate-600 dark:text-slate-300">
                    {progressVariance >= 0 ? (
                        <p className="leading-snug">
                            <strong className="text-emerald-600 dark:text-emerald-400 font-bold">Optimal Cost Efficiency:</strong> Physical delivery leads expenditure burn rate.
                        </p>
                    ) : (
                        <p className="leading-snug">
                            <strong className="text-rose-600 dark:text-rose-400 font-bold">Cost Over-Absorption Risk:</strong> Expenditure burn is outrunning certified physical completion.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
