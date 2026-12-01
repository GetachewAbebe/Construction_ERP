import Card from '@/Components/ui/Card';
import { money, number } from '@/lib/format';

export default function SubcontractPanel({
    pendingSubcontractorAmount,
    pendingSubcontractorCount,
    recentSubcontractorCertificates = [],
    totalSubcontractorGross,
    totalSubcontractorRetention,
}) {
    return (
        <Card
            title="Trade subcontractor commitments & interim certificates"
            description="Back-to-back specialized trade packages (asphalt, earthworks, MEP) with retention protection."
            link={{ href: '/contracts/subcontractors', label: 'Subcontractor registry' }}
        >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Gross certified</span>
                    <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {money(totalSubcontractorGross)}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Approved trade works</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Retention withheld</span>
                    <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                        {money(totalSubcontractorRetention)}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">Defects security buffer</span>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Pending sub payouts</span>
                    <div className={`text-lg font-semibold tabular-nums mt-0.5 ${
                        pendingSubcontractorAmount > 0
                            ? 'text-rose-700 dark:text-rose-400'
                            : 'text-slate-900 dark:text-white'
                    }`}>
                        {money(pendingSubcontractorAmount)}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {number(pendingSubcontractorCount)} certificates awaiting payment
                    </span>
                </div>
            </div>

            {recentSubcontractorCertificates.length > 0 && (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                    {recentSubcontractorCertificates.map((sc) => (
                        <div key={sc.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                                <div className="font-medium text-slate-900 dark:text-white flex items-center gap-2">
                                    <span>{sc.subcontractor?.name || 'Subcontractor'}</span>
                                    <span className="text-[11px] tabular-nums px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                        #{sc.certificate_number}
                                    </span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    {sc.project?.name || 'Project'} · {sc.work_description || 'Trade works'}
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <div className="font-medium tabular-nums text-slate-900 dark:text-white">
                                    {money(sc.net_payable)}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    Retention: {money(sc.retention_amount)} ({sc.retention_percent}%)
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}
