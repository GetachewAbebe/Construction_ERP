import { Printer } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import Card from '@/Components/ui/Card';
import StatusBadge from '@/Components/ui/StatusBadge';
import { money } from '@/lib/format';

export default function RecentVouchers({ recentTransactions = [] }) {
    return (
        <Card
            title="Recent approved disbursements & vouchers"
            description="Verified expense transactions with instant printable vouchers and field receipts."
            link={{ href: '/finance/expenses', label: 'Full expense register' }}
            flush
        >
            {recentTransactions.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    No approved financial transactions recorded yet.
                </div>
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentTransactions.map((tx) => (
                        <div
                            key={tx.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                                        {tx.description || 'Project Expenditure'}
                                    </span>
                                    {tx.reference_no && (
                                        <span className="text-[11px] tabular-nums px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                            #{tx.reference_no}
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                                    <span>{tx.project?.name || 'General Project'}</span>
                                    <span>·</span>
                                    <span>{tx.category ? tx.category.toUpperCase() : 'EXPENSE'}</span>
                                    <span>·</span>
                                    <span>{tx.expense_date ? <CalendarDate date={tx.expense_date} /> : 'Today'}</span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                <div className="text-right">
                                    <div className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                                        {money(tx.amount)}
                                    </div>
                                    <div className="mt-0.5">
                                        <StatusBadge status="approved" label="Authorized" />
                                    </div>
                                </div>
                                <a
                                    href={`/finance/expenses/${tx.id}/print`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                                    title="Print Expense Voucher"
                                >
                                    <Printer className="w-4 h-4" />
                                </a>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}
