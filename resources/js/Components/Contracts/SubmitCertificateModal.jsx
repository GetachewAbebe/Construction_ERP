import { X } from 'lucide-react';

export default function SubmitCertificateModal({
    certForm,
    computedNet,
    computedRetention,
    grossVal,
    handleCertSubmit,
    retentionRate,
    selectedSubForCert,
    setSelectedSubForCert,
}) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                        Issue Interim Payment Certificate (IPC)
                    </h3>
                    <p className="text-xs text-slate-400">
                        {selectedSubForCert.name} • {selectedSubForCert.trade}
                    </p>
                </div>
                <button
                    onClick={() => setSelectedSubForCert(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={handleCertSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Period Start
                        </label>
                        <input
                            type="date"
                            required
                            value={certForm.data.period_start}
                            onChange={(e) => certForm.setData('period_start', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Period End
                        </label>
                        <input
                            type="date"
                            required
                            value={certForm.data.period_end}
                            onChange={(e) => certForm.setData('period_end', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Work Measured & Items Executed <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                        rows={3}
                        required
                        value={certForm.data.work_description}
                        onChange={(e) => certForm.setData('work_description', e.target.value)}
                        placeholder="e.g. 450 m2 Hollow Concrete Block (HCB) wall at 2nd floor, curing completed, joint inspections passed."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Gross Valuation Amount (ETB) <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            required
                            value={certForm.data.gross_amount}
                            onChange={(e) => certForm.setData('gross_amount', e.target.value)}
                            placeholder="100,000.00"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-mono"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Retention Deducted (%)
                        </label>
                        <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={certForm.data.retention_percent}
                            onChange={(e) => certForm.setData('retention_percent', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-mono"
                        />
                    </div>
                </div>

                {/* Live Breakdown Box */}
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500">
                        <span>Gross Work Valuation:</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                            ETB {grossVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div className="flex justify-between text-amber-600 dark:text-amber-400">
                        <span>Less Retention ({retentionRate}%):</span>
                        <span className="font-mono font-bold">
                            - ETB {computedRetention.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                    <div className="pt-1.5 border-t border-slate-200 dark:border-slate-700 flex justify-between font-black text-emerald-600 dark:text-emerald-400 text-sm">
                        <span>Net Certified Payable:</span>
                        <span className="font-mono">
                            ETB {computedNet.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setSelectedSubForCert(null)}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={certForm.processing}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer shadow-md shadow-blue-600/20"
                    >
                        Authorize & Issue IPC
                    </button>
                </div>
            </form>
        </div>
    );
}
