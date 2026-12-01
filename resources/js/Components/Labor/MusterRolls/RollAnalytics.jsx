import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import { Link } from '@inertiajs/react';

export default function RollAnalytics({ projectLaborSpend, stats, tradeBreakdown }) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Chart: Donut Labor Spend Allocation by Project */}
            <div className="lg:col-span-6 h-full">
                <DonutBreakdownChart
                    title="Labor Cost Allocation by Project Site"
                    subtitle="Disbursed casual labor cash wages mapped across construction project sites"
                    data={projectLaborSpend}
                    valueKey="total"
                    labelKey="category"
                    centerLabel="Labor Cost"
                    currency="ETB"
                    emptyMessage="No project labor disbursements recorded."
                />
            </div>

            {/* Right Card: Artisan Craft & Trade Allocation */}
            <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div>
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                Active Craft &amp; Trade Deployment
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Headcount distribution by artisan craft and trade specialization
                            </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
                            {stats.total_workers_active} Active
                        </span>
                    </div>

                    <div className="space-y-3 mt-4">
                        {tradeBreakdown.map((t, idx) => {
                            const total = stats.total_workers_active || 1;
                            const pct = Math.round((t.total / total) * 100);
                            return (
                                <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center justify-between text-xs mb-1.5">
                                        <span className="font-bold text-slate-800 dark:text-slate-200">
                                            {t.category}
                                        </span>
                                        <span className="font-mono text-[11px] font-semibold text-slate-500">
                                            {t.total} Artisans ({pct}%)
                                        </span>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-emerald-600 transition-all"
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}

                        {tradeBreakdown.length === 0 && (
                            <div className="py-6 text-center text-xs text-slate-400">
                                No artisan trade records found.
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Verified field attendance data feeds</span>
                    <Link href="/labor/workers" className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                        Manage Roster Directory →
                    </Link>
                </div>
            </div>
        </div>
    );
}
