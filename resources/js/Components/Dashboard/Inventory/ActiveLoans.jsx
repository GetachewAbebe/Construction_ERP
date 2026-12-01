import { Printer, Repeat } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';

export default function ActiveLoans({ activeLoansList }) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Repeat className="w-5 h-5 text-indigo-600" />
                        <span>Active Field Material Loans &amp; Gate Passes</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Track site equipment, materials, and tools out on loan with verified gate pass receipts.
                    </p>
                </div>
                <Link
                    href="/inventory/loans"
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                    All Gate Passes &rarr;
                </Link>
            </div>

            {activeLoansList.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                    No materials or tools are currently out on site gate passes.
                </div>
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {activeLoansList.map((loan) => (
                        <div key={loan.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                                    <Repeat className="w-5 h-5" />
                                </div>
                                <div>
                                    <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                        <span>{loan.item?.name || 'Inventory Item'}</span>
                                        <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold">
                                            Qty: {loan.quantity} {loan.item?.unit || 'pcs'}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                                        <span>Borrower: <strong className="text-slate-700 dark:text-slate-300">{loan.employee ? `${loan.employee.first_name} ${loan.employee.last_name}` : 'Staff'}</strong></span>
                                        <span>·</span>
                                        <span>{loan.employee?.department_rel?.name || 'Operations'}</span>
                                        <span>·</span>
                                        <span>Due: {loan.due_date ? <CalendarDate date={loan.due_date} /> : 'Open'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                                    {loan.status ? loan.status.toUpperCase() : 'APPROVED'}
                                </span>
                                <a
                                    href={`/inventory/loans/${loan.id}/print`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                                    title="Print Gate Pass"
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
