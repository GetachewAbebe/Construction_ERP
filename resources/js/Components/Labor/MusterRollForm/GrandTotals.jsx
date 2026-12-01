import { CheckCircle2 } from 'lucide-react';

export default function GrandTotals({ data, processing, totals }) {
    return (
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6 text-xs">
                <div>
                    <span className="text-slate-500 block">Workers Present:</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-base">
                        {totals.workersPresent} <span className="text-xs font-normal text-slate-400">/ {data.items.length}</span>
                    </span>
                </div>
                <div className="border-l border-slate-200 dark:border-slate-800 pl-4">
                    <span className="text-slate-500 block">Regular Gross:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                        {totals.totalRegular.toLocaleString()} ETB
                    </span>
                </div>
                <div className="border-l border-slate-200 dark:border-slate-800 pl-4">
                    <span className="text-slate-500 block">Overtime Gross:</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400">
                        +{totals.totalOt.toLocaleString()} ETB
                    </span>
                </div>
                {totals.totalDeductions > 0 && (
                    <div className="border-l border-slate-200 dark:border-slate-800 pl-4">
                        <span className="text-slate-500 block">Deductions:</span>
                        <span className="font-bold text-rose-600">
                            -{totals.totalDeductions.toLocaleString()} ETB
                        </span>
                    </div>
                )}
                <div className="border-l-2 border-emerald-500 pl-4">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold block">Grand Net Payable:</span>
                    <span className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                        {totals.grandNet.toLocaleString()} ETB
                    </span>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <button
                    type="submit"
                    disabled={processing || data.items.length === 0}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-50"
                >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{processing ? 'Saving...' : 'Submit Wage Sheet'}</span>
                </button>
            </div>
        </div>
    );
}
