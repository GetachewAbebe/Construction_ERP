import { ArrowRight, Briefcase } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { formatCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function SubcontractPanel({
    pendingSubcontractorAmount,
    pendingSubcontractorCount,
    recentSubcontractorCertificates,
    totalSubcontractorGross,
    totalSubcontractorRetention,
}) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <div className="flex items-center gap-2">
                        <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400">
                            <Briefcase className="w-5 h-5" />
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            Trade Subcontractor Commitments &amp; Interim Certificates
                        </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Back-to-back specialized trade packages (asphalt, earthworks, MEP) with retention protection.
                    </p>
                </div>
                <Link
                    href="/contracts/subcontractors"
                    className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
                >
                    <span>Subcontractor Registry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Gross Certified</span>
                    <div className="text-base sm:text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
                        {formatCurrency(totalSubcontractorGross)}
                    </div>
                    <span className="text-[11px] text-slate-400">Approved trade works</span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Retention Withheld</span>
                    <div className="text-base sm:text-lg font-black font-mono text-teal-600 dark:text-teal-400 mt-1">
                        {formatCurrency(totalSubcontractorRetention)}
                    </div>
                    <span className="text-[11px] text-slate-400">Defects security buffer</span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Pending Sub Payouts</span>
                    <div className="text-base sm:text-lg font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
                        {formatCurrency(pendingSubcontractorAmount)}
                    </div>
                    <span className="text-[11px] text-slate-400">{pendingSubcontractorCount} certificates awaiting payment</span>
                </div>
            </div>

            {recentSubcontractorCertificates.length > 0 && (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentSubcontractorCertificates.map((sc) => (
                        <div key={sc.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div>
                                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <span>{sc.subcontractor?.name || 'Subcontractor'}</span>
                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        #{sc.certificate_number}
                                    </span>
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                    {sc.project?.name || 'Project'} · {sc.work_description || 'Trade works'}
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <div className="font-mono font-bold text-slate-900 dark:text-white">
                                    {formatCurrency(sc.net_payable)}
                                </div>
                                <div className="text-[10px] text-teal-600 dark:text-teal-400">
                                    Retention: {formatCurrency(sc.retention_amount)} ({sc.retention_percent}%)
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
