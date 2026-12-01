import { useState } from 'react';
import { Building2, Edit, Eye, Paperclip, Trash2 } from 'lucide-react';
import { Link, router } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency } from '@/Components/Expenses/helpers';
import Card from '@/Components/ui/Card';
import ConfirmModal from '@/Components/ui/ConfirmModal';
import Pagination from '@/Components/ui/Pagination';
import StatusBadge from '@/Components/ui/StatusBadge';

export default function ExpensesTable({ expenseList, expenses }) {
    const [pendingDelete, setPendingDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const confirmDelete = () => {
        if (!pendingDelete) return;
        setDeleting(true);
        router.delete(`/finance/expenses/${pendingDelete.id}`, {
            onFinish: () => {
                setDeleting(false);
                setPendingDelete(null);
            },
        });
    };

    return (
        <Card
            title="Expense vouchers"
            description={`Showing ${expenseList.length} of ${expenses?.total || 0} vouchers`}
            flush
        >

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
                                        <div className="flex items-center gap-1.5">
                                            <StatusBadge status={exp.status || 'pending'} />
                                            {exp.status === 'approved' && exp.payment_status && (
                                                <StatusBadge status={exp.payment_status} />
                                            )}
                                        </div>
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
                                                        type="button"
                                                        onClick={() => setPendingDelete(exp)}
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

            <Pagination meta={expenses} itemLabel="expenses" />

            <ConfirmModal
                open={pendingDelete !== null}
                title="Delete expense voucher?"
                message={`Delete "${pendingDelete?.description || pendingDelete?.category || 'this voucher'}"? Committed project budget will be released.`}
                confirmLabel="Delete voucher"
                processing={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setPendingDelete(null)}
            />
        </Card>
    );
}
