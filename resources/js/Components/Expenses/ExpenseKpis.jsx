import { CheckCircle2, Clock, DollarSign, TrendingUp } from 'lucide-react';
import { formatShortCurrency } from '@/Components/Expenses/helpers';

export default function ExpenseKpis({ stats }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Recorded Expenses */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Total Recorded Spend
                        </span>
                        <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                            {formatShortCurrency(stats.total_expenses)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                        <DollarSign className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Cumulative Ledger</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">All Vouchers</span>
                </div>
            </div>

            {/* Card 2: Approved & Cleared */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Approved &amp; Disbursed
                        </span>
                        <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                            {formatShortCurrency(stats.approved_amount)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <CheckCircle2 className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{stats.approved_count} Vouchers Approved</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Disbursed</span>
                </div>
            </div>

            {/* Card 3: Pending Approvals */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Pending Approval Queue
                        </span>
                        <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                            {formatShortCurrency(stats.pending_amount)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                        <Clock className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{stats.pending_count} Awaiting Sign-off</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">Needs Review</span>
                </div>
            </div>

            {/* Card 4: Current Month Run-Rate */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-purple-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Current Month Absorption
                        </span>
                        <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1">
                            {formatShortCurrency(stats.this_month_amount)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                        <TrendingUp className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Calendar Month Run-rate</span>
                    <span className="font-semibold text-purple-600 dark:text-purple-400">Live Pace</span>
                </div>
            </div>
        </div>
    );
}
