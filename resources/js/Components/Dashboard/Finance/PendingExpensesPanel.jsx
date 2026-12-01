import CalendarDate from '@/Components/CalendarDate';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import StatusBadge from '@/Components/ui/StatusBadge';
import { money, number } from '@/lib/format';

export default function PendingExpensesPanel({ pendingExpenseCount, pendingExpenses = [] }) {
    return (
        <Card
            title={`Pending expense requisitions (${number(pendingExpenseCount)})`}
            description="Project vouchers awaiting CFO signature and financial clearance."
            link={{ href: '/admin/requests/finance', label: 'Open approvals desk' }}
            flush
        >
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendingExpenses.map((exp) => (
                    <div
                        key={exp.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                    {exp.description || 'Project expense claim'}
                                </span>
                                <StatusBadge
                                    status="pending"
                                    label={exp.category ? exp.category.toUpperCase() : 'GENERAL'}
                                />
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                                <span>{exp.project?.name || 'Site Operations'}</span>
                                <span>·</span>
                                <span>By {exp.user?.name || 'Staff'}</span>
                                <span>·</span>
                                <span>{exp.expense_date ? <CalendarDate date={exp.expense_date} /> : 'Pending'}</span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            <div className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                                {money(exp.amount)}
                            </div>
                            <Button href="/admin/requests/finance" variant="secondary">
                                Review
                            </Button>
                        </div>
                    </div>
                ))}
            </div>
        </Card>
    );
}
