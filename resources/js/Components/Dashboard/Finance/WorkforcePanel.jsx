import { ArrowRight, ChevronRight, Plus, Users } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency, formatShortCurrency, getMusterRollBadgeClass } from '@/Components/Dashboard/Finance/helpers';

export default function WorkforcePanel({ permanentStaffMonthlyPayroll, recentMusterRolls, totalCasualLaborPaid, totalWorkforceBurn }) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
                            <Users className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                Workforce Payroll &amp; Labor Outflows
                            </h3>
                            <p className="text-[11px] text-slate-400">
                                Permanent Staff Salaries &amp; Site Casual Daily Wages
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/labor/muster-rolls"
                        className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 shrink-0"
                    >
                        <span>All Daily Wage Sheets</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {/* WORKFORCE STAT STRIP */}
                <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 mb-4">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Staff Salaries</span>
                        <div className="text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
                            {formatShortCurrency(permanentStaffMonthlyPayroll)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Casual Wages</span>
                        <div className="text-sm font-black text-purple-600 dark:text-purple-400 font-mono mt-0.5">
                            {formatShortCurrency(totalCasualLaborPaid)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Workforce Burn</span>
                        <div className="text-sm font-black text-rose-600 dark:text-rose-400 font-mono mt-0.5">
                            {formatShortCurrency(totalWorkforceBurn)}
                        </div>
                    </div>
                </div>

                {/* RECENT MUSTER ROLLS LIST */}
                <div className="space-y-2.5">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Recent Labor Wage Sheets
                    </div>
                    {recentMusterRolls.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                            No labor wage sheets recorded yet.
                        </div>
                    ) : (
                        recentMusterRolls.map((mr) => (
                            <div
                                key={mr.id}
                                className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-3 text-xs"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-900 dark:text-white truncate">
                                            {mr.muster_roll_no}
                                        </span>
                                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold capitalize ${getMusterRollBadgeClass(mr.status)}`}>
                                            {mr.status}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                        <span>{mr.project?.name || 'Project'}</span>
                                        <span>·</span>
                                        <span>{mr.total_workers || 0} Workers</span>
                                        <span>·</span>
                                        {mr.date ? <CalendarDate date={mr.date} /> : <span>Today</span>}
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                                        {formatCurrency(mr.total_net_amount || 0)}
                                    </div>
                                    <Link
                                        href={`/labor/muster-rolls/${mr.id}`}
                                        className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                                    >
                                        Audit Sheet &rarr;
                                    </Link>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Link
                    href="/hr/attendance/monthly-summary"
                    className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
                >
                    <span>Monthly Staff Payroll Ledger</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                    href="/labor/muster-rolls/create"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Log Wage Sheet</span>
                </Link>
            </div>
        </div>
    );
}
