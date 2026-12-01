import { Briefcase, CreditCard, FileSpreadsheet, FileText, Users, Wallet } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { formatShortCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function ExecutiveKpis({
    activeEmployeesCount,
    outstandingReceivables,
    pendingIpcCount,
    pendingMusterRollPayout,
    permanentStaffMonthlyPayroll,
    setActiveTab,
    totalBudget,
    totalCasualLaborPaid,
    totalCertifiedRevenue,
    totalClientCollected,
    totalExpenses,
    totalProjects,
    usagePercentage,
}) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-6 gap-3.5 sm:gap-4">
            {/* 1. Total Capital Budget */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Project Budgets
                        </span>
                        <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                            {formatShortCurrency(totalBudget)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                        <Briefcase className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{totalProjects} Portfolios</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">Contract Sum</span>
                </div>
            </div>

            {/* 2. Disbursed Project Expenses */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Total Disbursed
                        </span>
                        <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                            {formatShortCurrency(totalExpenses)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                        <CreditCard className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Burn Ratio</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">{usagePercentage}% Spent</span>
                </div>
            </div>

            {/* 3. Certified Client IPC Revenue */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-indigo-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Certified Revenue (IPC)
                        </span>
                        <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono mt-1">
                            {formatShortCurrency(totalCertifiedRevenue)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                        <FileText className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{pendingIpcCount} IPC Claims</span>
                    <button onClick={() => setActiveTab('billing')} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                        View Claims
                    </button>
                </div>
            </div>

            {/* 4. Client Cash Collected */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Cash Collected
                        </span>
                        <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                            {formatShortCurrency(totalClientCollected)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <Wallet className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Uncollected Due</span>
                    <span className="font-bold text-rose-500 dark:text-rose-400 font-mono">
                        {formatShortCurrency(outstandingReceivables)}
                    </span>
                </div>
            </div>

            {/* 5. Permanent Staff Monthly Payroll */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-teal-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Monthly Staff Salaries
                        </span>
                        <div className="text-xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                            {formatShortCurrency(permanentStaffMonthlyPayroll)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0">
                        <Users className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{activeEmployeesCount} Staff</span>
                    <Link href="/hr/attendance/monthly-summary" className="font-semibold text-teal-600 dark:text-teal-400 hover:underline">
                        Payroll
                    </Link>
                </div>
            </div>

            {/* 6. Casual Labor Site Payouts */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-purple-500/40 transition-colors">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Site Casual Labor Paid
                        </span>
                        <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1">
                            {formatShortCurrency(totalCasualLaborPaid)}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                        <FileSpreadsheet className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Muster Awaiting</span>
                    <span className="font-bold text-purple-600 dark:text-purple-400 font-mono">
                        {formatShortCurrency(pendingMusterRollPayout)}
                    </span>
                </div>
            </div>
        </div>
    );
}
