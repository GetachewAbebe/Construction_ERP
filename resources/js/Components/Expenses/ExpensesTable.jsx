import { Building2, Edit, Eye, Paperclip, Receipt, Trash2 } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency, handleDelete } from '@/Components/Expenses/helpers';

export default function ExpensesTable({ expenseList, expenses }) {
    return (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Receipt className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Detailed Expenditure Ledger
                    </h2>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                    Showing {expenseList.length} of {expenses?.total || 0} vouchers
                </span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="py-3.5 px-4">Expense &amp; Reference</th>
                            <th className="py-3.5 px-4">Date</th>
                            <th className="py-3.5 px-4">Category</th>
                            <th className="py-3.5 px-4">Project</th>
                            <th className="py-3.5 px-4">Amount (ETB)</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {expenseList.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                                    No expenditures logged matching current filter criteria.
                                </td>
                            </tr>
                        ) : (
                            expenseList.map((exp) => (
                                <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                    <td className="py-3.5 px-4">
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-bold text-slate-900 dark:text-white">
                                                {exp.description || exp.category}
                                            </span>
                                            {exp.attachment_path && (
                                                <Link
                                                    href={`/finance/expenses/${exp.id}`}
                                                    title="Receipt Document Attached"
                                                    className="text-blue-600 dark:text-blue-400 hover:text-blue-700 inline-flex items-center"
                                                >
                                                    <Paperclip className="w-3.5 h-3.5" />
                                                </Link>
                                            )}
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                            Ref: {exp.reference_no || `EXP-${exp.id}`}
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                                        {exp.expense_date ? <CalendarDate date={exp.expense_date} /> : '—'}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 text-[11px]">
                                            {exp.category}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 text-xs">
                                        <div className="flex items-center gap-1">
                                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                            <span>{exp.project ? exp.project.name : 'General Overhead'}</span>
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                        {formatCurrency(exp.amount)}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                            exp.status === 'approved'
                                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                                : exp.status === 'rejected'
                                                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                                                : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                        }`}>
                                            {exp.status || 'Pending'}
                                        </span>
                                        {exp.status === 'approved' && exp.payment_status && (
                                            <span className={`ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${exp.payment_status === 'paid' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'}`}>
                                                {exp.payment_status}
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <Link
                                                href={`/finance/expenses/${exp.id}`}
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                title="Voucher"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Link>
                                            {exp.status === 'pending' && (
                                                <>
                                                    <Link
                                                        href={`/finance/expenses/${exp.id}/edit`}
                                                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                        title="Edit"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        onClick={() => handleDelete(exp.id)}
                                                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {expenses?.links && expenses.links.length > 3 && (
                <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                    <div>
                        Showing {expenses.from || 0} to {expenses.to || 0} of {expenses.total || 0} expenses
                    </div>
                    <div className="flex items-center gap-1">
                        {expenses.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                preserveScroll
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                    link.active
                                        ? 'bg-blue-600 text-white'
                                        : link.url
                                        ? 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                        : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
