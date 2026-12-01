import { Printer } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import Card from '@/Components/ui/Card';
import StatusBadge from '@/Components/ui/StatusBadge';
import { number } from '@/lib/format';

export default function ActiveLoans({ activeLoansList = [] }) {
    return (
        <Card
            title="Active field material loans & gate passes"
            description="Track site equipment, materials, and tools out on loan with verified gate pass receipts."
            link={{ href: '/inventory/loans', label: 'All gate passes' }}
            flush
        >
            {activeLoansList.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    No materials or tools are currently out on site gate passes.
                </div>
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeLoansList.map((loan) => (
                        <div
                            key={loan.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                                        {loan.item?.name || 'Inventory Item'}
                                    </span>
                                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                        Qty: {number(loan.quantity)} {loan.item?.unit || 'pcs'}
                                    </span>
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                                    <span>
                                        Borrower:{' '}
                                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                                            {loan.employee ? `${loan.employee.first_name} ${loan.employee.last_name}` : 'Staff'}
                                        </span>
                                    </span>
                                    <span>·</span>
                                    <span>{loan.employee?.department_rel?.name || 'Operations'}</span>
                                    <span>·</span>
                                    <span>
                                        Due: {loan.due_date ? <CalendarDate date={loan.due_date} /> : 'Open'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                <StatusBadge status={loan.status || 'approved'} />
                                <a
                                    href={`/inventory/loans/${loan.id}/print`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                                    title="Print Gate Pass"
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
