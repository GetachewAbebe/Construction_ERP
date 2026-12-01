import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';

export default function ExpensesTab({ approvedSpent, budget, expenses, pendingSpent, remaining }) {
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Authorized Budget</span>
                    <div className="text-xl font-black text-slate-900 dark:text-white mt-1 font-mono">
                        ETB {budget.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                </div>

                <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-4">
                    <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Approved Spent</span>
                    <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1 font-mono">
                        ETB {approvedSpent.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                </div>

                <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-4">
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">Pending Approvals</span>
                    <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1 font-mono">
                        ETB {pendingSpent.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                </div>

                <div className="rounded-2xl border border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-4">
                    <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider block">Remaining Balance</span>
                    <div className="text-xl font-black text-blue-900 dark:text-blue-200 mt-1 font-mono">
                        ETB {remaining.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                </div>
            </div>

            {/* Expenses Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Transaction & Expense Journal ({expenses.length})
                    </h2>
                    <Link
                        href="/finance/expenses/create"
                        className="px-3 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm"
                    >
                        Log Expenditure
                    </Link>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th className="py-3 px-4">Date</th>
                                <th className="py-3 px-4">Category & Description</th>
                                <th className="py-3 px-4">Filed By</th>
                                <th className="py-3 px-4">Amount (ETB)</th>
                                <th className="py-3 px-4">Status</th>
                                <th className="py-3 px-4 text-right">Voucher</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {expenses.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                                        No expenditure transactions charged to this site yet.
                                    </td>
                                </tr>
                            ) : (
                                expenses.map((exp) => (
                                    <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400 text-[11px]">
                                            {exp.expense_date ? <CalendarDate date={exp.expense_date} /> : '—'}
                                        </td>
                                        <td className="py-3 px-4">
                                            <div className="font-bold text-slate-900 dark:text-white">
                                                {exp.category}
                                            </div>
                                            <div className="text-[11px] text-slate-400 truncate max-w-xs">
                                                {exp.description || '—'}
                                            </div>
                                        </td>
                                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                            {exp.user?.name || 'Authorized Agent'}
                                        </td>
                                        <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                            {Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="py-3 px-4">
                                            <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                exp.status === 'approved'
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                                    : exp.status === 'rejected'
                                                    ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                                                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                            }`}>
                                                {exp.status}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-right">
                                            <Link
                                                href={`/finance/expenses/${exp.id}`}
                                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-[11px] transition-colors"
                                            >
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
