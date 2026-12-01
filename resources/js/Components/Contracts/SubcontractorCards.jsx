import { Building2, FileCheck2 } from 'lucide-react';

export default function SubcontractorCards({ setSelectedSubForCert, setSelectedSubForView, subList }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subList.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-400 text-xs bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    No trade subcontractors registered yet. Click "Register Trade Contract" to add one.
                </div>
            ) : (
                subList.map((sub) => {
                    const contractSum = Number(sub.contract_sum) || 0;
                    const certified = Number(sub.total_certified) || 0;
                    const remaining = Number(sub.remaining_balance) || 0;
                    const percent = contractSum > 0 ? Math.min(100, Math.round((certified / contractSum) * 100)) : 0;
                    const certs = sub.certificates || [];

                    return (
                        <div
                            key={sub.id}
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between space-y-4"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                                            {sub.name}
                                        </h3>
                                        <div className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                                            {sub.trade}
                                        </div>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        {sub.contract_number}
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-2">
                                    <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    <span className="truncate">{sub.project?.name || 'Corporate Multi-Site'}</span>
                                </div>

                                {/* Financial Progress */}
                                <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-2">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-400">Contract Value:</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                                            ETB {Number(contractSum).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-400">Certified to Date:</span>
                                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                            ETB {Number(certified).toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="text-slate-400">Remaining Commitment:</span>
                                        <span className="font-mono font-semibold text-slate-600 dark:text-slate-300">
                                            ETB {Number(remaining).toLocaleString()}
                                        </span>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="pt-1">
                                        <div className="flex justify-between text-[10px] text-slate-400 mb-1 font-semibold">
                                            <span>Financial Progress</span>
                                            <span>{percent}%</span>
                                        </div>
                                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                            <div
                                                className="h-full rounded-full bg-blue-600"
                                                style={{ width: `${percent}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                {/* Contact Person */}
                                {sub.contact_person && (
                                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-3">
                                        <span>👤 {sub.contact_person}</span>
                                        {sub.phone && <span>📞 {sub.phone}</span>}
                                    </div>
                                )}
                            </div>

                            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedSubForView(sub)}
                                    className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                                >
                                    View IPCs ({certs.length})
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setSelectedSubForCert(sub)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-blue-700 dark:text-blue-300 text-xs font-bold transition-colors cursor-pointer"
                                >
                                    <FileCheck2 className="w-3.5 h-3.5" />
                                    <span>Issue IPC</span>
                                </button>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
}
