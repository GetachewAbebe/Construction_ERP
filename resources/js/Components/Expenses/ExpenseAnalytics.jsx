import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { formatShortCurrency } from '@/Components/Expenses/helpers';

export default function ExpenseAnalytics({ categoryBreakdown, handleStatusPill, selectedStatus, stats }) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Chart: Donut Breakdown by Category */}
            <div className="lg:col-span-6 h-full">
                <DonutBreakdownChart
                    title="Expenditure Breakdown by Category"
                    subtitle="Procurement materials, logistics, fleet, and site equipment expenditure absorption"
                    data={categoryBreakdown}
                    valueKey="total"
                    labelKey="category"
                    centerLabel="Total Spent"
                    currency="ETB"
                    emptyMessage="No categorized expenditure records found."
                />
            </div>

            {/* Right Card: Voucher Audit & Status Distribution */}
            <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                        <div>
                            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                Voucher Audit &amp; Settlement Flow
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Settlement status distribution across all logged payment vouchers
                            </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                            Treasury Queue
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                        {/* Approved */}
                        <div
                            onClick={() => handleStatusPill('approved')}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                selectedStatus === 'approved'
                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-sm'
                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:border-emerald-300'
                            }`}
                        >
                            <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                                </span>
                                <span className="text-[11px] font-mono font-bold text-slate-500">{stats.approved_count}</span>
                            </div>
                            <div className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
                                {formatShortCurrency(stats.approved_amount)}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">Posted to accounts</div>
                        </div>

                        {/* Pending */}
                        <div
                            onClick={() => handleStatusPill('pending')}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                selectedStatus === 'pending'
                                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 shadow-sm'
                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:border-amber-300'
                            }`}
                        >
                            <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" /> Pending
                                </span>
                                <span className="text-[11px] font-mono font-bold text-slate-500">{stats.pending_count}</span>
                            </div>
                            <div className="text-base font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                                {formatShortCurrency(stats.pending_amount)}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">Awaiting approval</div>
                        </div>

                        {/* Rejected */}
                        <div
                            onClick={() => handleStatusPill('rejected')}
                            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                selectedStatus === 'rejected'
                                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 shadow-sm'
                                    : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:border-rose-300'
                            }`}
                        >
                            <div className="flex items-center justify-between text-xs mb-1">
                                <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                    <XCircle className="w-3.5 h-3.5" /> Rejected
                                </span>
                                <span className="text-[11px] font-mono font-bold text-slate-500">{stats.rejected_count}</span>
                            </div>
                            <div className="text-base font-black text-slate-700 dark:text-slate-300 font-mono mt-1">
                                Archived
                            </div>
                            <div className="text-[10px] text-slate-400 mt-1">Disapproved entries</div>
                        </div>
                    </div>

                    {/* Top Spend Highlights */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                            Prominent Expense Headings:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {categoryBreakdown.slice(0, 4).map((c, i) => (
                                <span
                                    key={i}
                                    className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                                >
                                    {c.category}: <strong>{formatShortCurrency(c.total)}</strong>
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Click any status card above to quick-filter</span>
                    <button
                        type="button"
                        onClick={() => handleStatusPill('')}
                        className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                        Show All Vouchers →
                    </button>
                </div>
            </div>
        </div>
    );
}
