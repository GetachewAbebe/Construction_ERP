import { ChevronRight, FileText, Plus } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import { formatCurrency, formatShortCurrency, getIpcBadgeClass } from '@/Components/Dashboard/Finance/helpers';

export default function ClientBillingPanel({
    outstandingReceivables,
    recentCertificates,
    totalCertifiedRevenue,
    totalClientCollected,
    totalRetentionHeld,
}) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
            <div>
                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                            <FileText className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                FIDIC Client Billing &amp; IPC Receivables
                            </h3>
                            <p className="text-[11px] text-slate-400">
                                Interim Payment Certificates, Advance Recovery &amp; Retention Buffer
                            </p>
                        </div>
                    </div>
                    <Link
                        href="/finance/client-certificates"
                        className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0"
                    >
                        <span>All IPCs</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {/* IPC STAT STRIP */}
                <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 mb-4">
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Certified</span>
                        <div className="text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
                            {formatShortCurrency(totalCertifiedRevenue)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Collected</span>
                        <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                            {formatShortCurrency(totalClientCollected)}
                        </div>
                    </div>
                    <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Retention Held</span>
                        <div className="text-sm font-black text-amber-600 dark:text-amber-400 font-mono mt-0.5">
                            {formatShortCurrency(totalRetentionHeld)}
                        </div>
                    </div>
                </div>

                {/* RECENT CERTIFICATES LIST */}
                <div className="space-y-2.5">
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Recent Progress Certificates
                    </div>
                    {recentCertificates.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
                            No client payment certificates registered yet.
                        </div>
                    ) : (
                        recentCertificates.map((cert) => (
                            <div
                                key={cert.id}
                                className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-3 text-xs"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-900 dark:text-white truncate">
                                            {cert.certificate_no}
                                        </span>
                                        <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold capitalize ${getIpcBadgeClass(cert.status)}`}>
                                            {cert.status.replace('_', ' ')}
                                        </span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                        <span>{cert.project?.name || 'Project'}</span>
                                        <span>·</span>
                                        <span>Due:</span>
                                        {cert.payment_due_date ? <CalendarDate date={cert.payment_due_date} /> : <span>N/A</span>}
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    <div className="font-mono font-bold text-slate-900 dark:text-white">
                                        {formatCurrency(cert.total_certified_amount || 0)}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                        Due: {formatCurrency(cert.balance_due || 0)}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">
                    Outstanding Receivables: <strong className="text-slate-900 dark:text-white font-mono">{formatCurrency(outstandingReceivables)}</strong>
                </span>
                <Link
                    href="/finance/client-certificates/create"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Claim</span>
                </Link>
            </div>
        </div>
    );
}
