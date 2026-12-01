import { Building2, Calendar, Eye, FileSpreadsheet, Printer, Receipt, Users } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency, getStatusBadge } from '@/Components/Labor/MusterRolls/helpers';

export default function RollsTable({ musterRolls, rolls }) {
    return (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Daily Wage Ledger &amp; Cash Payouts
                    </h2>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                    Showing {rolls.length} of {musterRolls?.total || 0} sheets
                </span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                        <tr>
                            <th className="py-3 px-4">Wage Sheet #</th>
                            <th className="py-3 px-4">Work Date</th>
                            <th className="py-3 px-4">Project Site</th>
                            <th className="py-3 px-4">Activity / Description</th>
                            <th className="py-3 px-4 text-center">Labor Count</th>
                            <th className="py-3 px-4 text-right">Net Wages</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {rolls.length === 0 ? (
                            <tr>
                                <td colSpan="8" className="py-10 text-center text-slate-500 dark:text-slate-400">
                                    No daily labor wage sheets recorded matching current filter criteria.
                                </td>
                            </tr>
                        ) : (
                            rolls.map((roll) => (
                                <tr key={roll.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                        <Link href={`/labor/muster-rolls/${roll.id}`} className="hover:underline">
                                            {roll.muster_roll_no}
                                        </Link>
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                                        <span className="flex items-center gap-1.5">
                                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                            <CalendarDate date={roll.date} />
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">
                                        <span className="flex items-center gap-1.5">
                                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                            {roll.project?.name || 'Project Site'}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                                        {roll.title || 'Civil Works & Site Operations'}
                                    </td>
                                    <td className="py-3.5 px-4 text-center">
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                            <Users className="w-3 h-3 text-amber-500" />
                                            {roll.total_workers} workers
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 dark:text-white font-mono">
                                        {formatCurrency(roll.total_net_amount)} ETB
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <div className="flex flex-col gap-1">
                                            {getStatusBadge(roll.status)}
                                            {roll.expense_id && (
                                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                                                    <Receipt className="w-2.5 h-2.5" /> Expense #{roll.expense?.reference_no || roll.muster_roll_no}
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="inline-flex items-center gap-1">
                                            <Link
                                                href={`/labor/muster-rolls/${roll.id}`}
                                                className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                                title="View Details"
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Link>
                                            <a
                                                href={`/labor/muster-rolls/${roll.id}/print`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                                title="Print Sheet"
                                            >
                                                <Printer className="w-4 h-4" />
                                            </a>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {musterRolls?.links && musterRolls.links.length > 3 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                    <span className="text-slate-500">
                        Showing {musterRolls.from || 0} to {musterRolls.to || 0} of {musterRolls.total} sheets
                    </span>
                    <div className="flex gap-1">
                        {musterRolls.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3 py-1 rounded-lg border ${
                                    link.active
                                        ? 'bg-emerald-600 border-emerald-600 text-white font-bold'
                                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                } ${!link.url ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
