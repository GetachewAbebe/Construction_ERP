import { Clock, DollarSign, HardHat, Users } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { formatShortCurrency } from '@/Components/Labor/MusterRolls/helpers';

export default function RollKpis({ stats }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Casual Labor Paid */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Total Casual Labor Paid
                        </span>
                        <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                            {formatShortCurrency(stats.total_disbursed)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <DollarSign className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{stats.paid_rolls} Completed Sheets</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Expense Posted</span>
                </div>
            </div>

            {/* Card 2: Permanent Staff Monthly Wage Base */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-teal-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Permanent Staff Monthly Base
                        </span>
                        <div className="text-xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                            {formatShortCurrency(stats.permanent_staff_monthly_payroll)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0">
                        <Users className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{stats.permanent_staff_count || 'All'} Salaried Staff</span>
                    <Link href="/hr/attendance/monthly-summary" className="font-semibold text-teal-600 dark:text-teal-400 hover:underline">
                        Audit Payroll →
                    </Link>
                </div>
            </div>

            {/* Card 3: Active Labor Force */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-indigo-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Active Site Labor Force
                        </span>
                        <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                            {stats.total_workers_active} <span className="text-xs font-normal text-slate-400">Workers</span>
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                        <HardHat className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Masons, Carpenters &amp; Helpers</span>
                    <Link href="/labor/workers" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                        Roster →
                    </Link>
                </div>
            </div>

            {/* Card 4: Pending Wage Approvals */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Pending Wage Approvals
                        </span>
                        <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                            {stats.pending_approval} <span className="text-xs font-normal text-slate-400">Sheets</span>
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                        <Clock className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Awaiting PM / Finance Sign-off</span>
                    <span className="font-semibold text-amber-600 dark:text-amber-400">Action Queue</span>
                </div>
            </div>
        </div>
    );
}
