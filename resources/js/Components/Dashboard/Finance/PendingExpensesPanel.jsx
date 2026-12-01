import { Link } from '@inertiajs/react';
import { ArrowRight, Building2 } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function PendingExpensesPanel({ pendingExpenseCount, pendingExpenses }) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-amber-200 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/20 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900 p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                            Action Required
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            Pending Expense Requisitions ({pendingExpenseCount})
                        </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Project vouchers awaiting CFO signature and financial clearance.
                    </p>
                </div>
                <Link
                    href="/admin/requests/finance"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                    <span>Open Approvals Desk</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingExpenses.map((exp) => (
                    <div
                        key={exp.id}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 shadow-xs flex flex-col justify-between gap-3"
                    >
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                                    {exp.category ? exp.category.toUpperCase() : 'GENERAL'}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                    {exp.expense_date ? <CalendarDate date={exp.expense_date} /> : 'Pending'}
                                </span>
                            </div>
                            <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                                {formatCurrency(exp.amount)}
                            </div>
                            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 truncate">
                                {exp.description || 'Project expense claim'}
                            </p>
                            <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-slate-400" />
                                <span className="truncate">{exp.project?.name || 'Site Operations'}</span>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-400">
                                By: <strong className="text-slate-600 dark:text-slate-300">{exp.user?.name || 'Staff'}</strong>
                            </span>
                            <Link
                                href="/admin/requests/finance"
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors"
                            >
                                Review
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
