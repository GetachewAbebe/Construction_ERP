import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import EmptyState from '@/Components/ui/EmptyState';
import StatusBadge from '@/Components/ui/StatusBadge';
import { money } from '@/lib/format';

export default function RecentExpenses({ expenses }) {
    if (expenses.length === 0) {
        return <EmptyState>No expenses recorded yet.</EmptyState>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
                <thead>
                    <tr className="border-y border-slate-100 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                        <th className="px-5 py-2 font-medium">Expense</th>
                        <th className="px-3 py-2 font-medium">Project</th>
                        <th className="px-3 py-2 font-medium">Date</th>
                        <th className="px-3 py-2 font-medium text-right">Amount (ETB)</th>
                        <th className="px-5 py-2 font-medium">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {expenses.map((expense) => (
                        <tr key={expense.id}>
                            <td className="px-5 py-2.5">
                                <Link href={`/finance/expenses/${expense.id}`} className="font-medium text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400">{expense.description}</Link>
                                {expense.reference && <div className="text-slate-500 dark:text-slate-400">{expense.reference}</div>}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{expense.project}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap text-slate-600 dark:text-slate-300"><CalendarDate date={expense.date} /></td>
                            <td className="px-3 py-2.5 text-right tabular-nums">{money(expense.amount)}</td>
                            <td className="px-5 py-2.5"><StatusBadge status={expense.status} /></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
