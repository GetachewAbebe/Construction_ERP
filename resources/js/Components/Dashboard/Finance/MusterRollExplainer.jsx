import { ChevronRight, Clock, HardHat, Info, Plus, Receipt, ShieldCheck } from 'lucide-react';
import { Link } from '@inertiajs/react';

export default function MusterRollExplainer({ setShowMusterExplainer, showMusterExplainer }) {
    return (
        <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-900 p-4 sm:p-5 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                        <HardHat className="w-5 h-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                Site Casual Labor Wage Disbursements
                            </h3>
                            <button
                                onClick={() => setShowMusterExplainer(!showMusterExplainer)}
                                className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
                            >
                                <Info className="w-3.5 h-3.5" />
                                <span>{showMusterExplainer ? 'Hide Details' : 'How does this work?'}</span>
                            </button>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                            Casual labor wage calculations and cash disbursements for day artisans, computed from field-verified daily labor attendance.
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <Link
                        href="/labor/muster-rolls/create"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Wage Roll</span>
                    </Link>
                    <Link
                        href="/labor/muster-rolls"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
                    >
                        <span>All Payout Logs</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            {showMusterExplainer && (
                <div className="mt-4 pt-4 border-t border-indigo-100 dark:border-indigo-900/60 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-indigo-100 dark:border-indigo-900/40">
                        <div className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 mb-1">
                            <Clock className="w-4 h-4" />
                            <span>1. Field Attendance Verification</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                            Site supervisors log daily attendance and overtime on site. Finance fetches the verified headcounts to calculate and disburse wages.
                        </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-indigo-100 dark:border-indigo-900/40">
                        <div className="font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                            <Receipt className="w-4 h-4" />
                            <span>2. Automated Wage Formulas</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                            Auto-calculates (Daily Base Rate + Overtime @ 1.5× rate - Deductions) with instant digital signatures or worker verification.
                        </p>
                    </div>

                    <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-indigo-100 dark:border-indigo-900/40">
                        <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
                            <ShieldCheck className="w-4 h-4" />
                            <span>3. Automatic Expense Voucher</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                            When paid, the ERP auto-generates an approved Project Expense Voucher under category "Labor", instantly updating your project cost matrix without double-entry!
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
