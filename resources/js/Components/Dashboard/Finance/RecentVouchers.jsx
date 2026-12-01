import { CheckCircle2, CreditCard, Printer, ShieldCheck } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function RecentVouchers({ recentTransactions }) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-teal-600" />
                        <span>Recent Approved Disbursements &amp; Vouchers</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Verified expense transactions with instant printable vouchers and field receipts.
                    </p>
                </div>
                <Link
                    href="/finance/expenses"
                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                    Full Expense Register &rarr;
                </Link>
            </div>

            {recentTransactions.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                    No approved financial transactions recorded yet.
                </div>
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {recentTransactions.map((tx) => (
                        <div key={tx.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                    <CheckCircle2 className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                        <span>{tx.description || 'Project Expenditure'}</span>
                                        {tx.reference_no && (
                                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                                #{tx.reference_no}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                                        <span>{tx.project?.name || 'General Project'}</span>
                                        <span>·</span>
                                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                                            {tx.category ? tx.category.toUpperCase() : 'EXPENSE'}
                                        </span>
                                        <span>·</span>
                                        <span>{tx.expense_date ? <CalendarDate date={tx.expense_date} /> : 'Today'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                <div className="text-right">
                                    <div className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                                        {formatCurrency(tx.amount)}
                                    </div>
                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center justify-end gap-1">
                                        <ShieldCheck className="w-3 h-3" />
                                        Authorized
                                    </span>
                                </div>
                                <a
                                    href={`/finance/expenses/${tx.id}/print`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                                    title="Print Expense Voucher"
                                >
                                    <Printer className="w-4 h-4" />
                                </a>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
