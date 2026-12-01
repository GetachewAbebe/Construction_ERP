import { Plus } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import StatusBadge from '@/Components/ui/StatusBadge';
import { money, shortMoney } from '@/lib/format';

export default function ClientBillingPanel({
    outstandingReceivables,
    recentCertificates = [],
    totalCertifiedRevenue,
    totalClientCollected,
    totalRetentionHeld,
}) {
    return (
        <Card
            title="FIDIC client billing & IPC receivables"
            description="Interim Payment Certificates, advance recovery & retention buffer."
            link={{ href: '/finance/client-certificates', label: 'All IPCs' }}
            className="flex flex-col justify-between"
        >
            <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Certified</span>
                        <div className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                            {shortMoney(totalCertifiedRevenue)}
                        </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Collected</span>
                        <div className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                            {shortMoney(totalClientCollected)}
                        </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Retention held</span>
                        <div className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                            {shortMoney(totalRetentionHeld)}
                        </div>
                    </div>
                </div>

                <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                        Recent progress certificates
                    </div>
                    {recentCertificates.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                            No client payment certificates registered yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {recentCertificates.map((cert) => (
                                <div
                                    key={cert.id}
                                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-slate-900 dark:text-white truncate">
                                                {cert.certificate_no}
                                            </span>
                                            <StatusBadge status={cert.status} />
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                            <span>{cert.project?.name || 'Project'}</span>
                                            <span>·</span>
                                            <span>Due:</span>
                                            {cert.payment_due_date ? <CalendarDate date={cert.payment_due_date} /> : <span>N/A</span>}
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="font-medium text-slate-900 dark:text-white tabular-nums">
                                            {money(cert.total_certified_amount || 0)}
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                            Due: {money(cert.balance_due || 0)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    Outstanding receivables:{' '}
                    <strong className="font-medium text-slate-900 dark:text-white tabular-nums">
                        {money(outstandingReceivables)}
                    </strong>
                </span>
                <Button href="/finance/client-certificates/create" icon={Plus}>
                    New claim
                </Button>
            </div>
        </Card>
    );
}
