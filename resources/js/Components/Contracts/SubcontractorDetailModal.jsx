import { X } from 'lucide-react';
import { certStatusClass } from '@/Components/Contracts/helpers';

export default function SubcontractorDetailModal({
    approveCertificate,
    canPay,
    payForm,
    payingCert,
    paymentFields,
    rejectCertificate,
    releasing,
    selectedSubForView,
    setPayingCert,
    setReleasing,
    setSelectedSubForView,
    submitPayment,
}) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                        Payment Certificates Registry
                    </h3>
                    <p className="text-xs text-slate-400">
                        {selectedSubForView.name} • {selectedSubForView.contract_number}
                    </p>
                </div>
                <button
                    onClick={() => setSelectedSubForView(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            {(!selectedSubForView.certificates || selectedSubForView.certificates.length === 0) ? (
                <div className="py-8 text-center text-xs text-slate-400">
                    No payment certificates issued yet for this subcontractor contract.
                </div>
            ) : (
                <div className="space-y-3">
                    {selectedSubForView.certificates.map((cert) => (
                        <div
                            key={cert.id}
                            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 space-y-2 text-xs"
                        >
                            <div className="flex items-center justify-between">
                                <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                                    #{cert.certificate_number}
                                </div>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${certStatusClass(cert.status)}`}>
                                    {cert.status === 'pending' ? 'awaiting approval' : cert.status}
                                </span>
                            </div>

                            <p className="text-slate-700 dark:text-slate-300 text-[11px] leading-relaxed">
                                {cert.work_description}
                            </p>

                            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200/60 dark:border-slate-700/60 font-mono text-[11px]">
                                <div>
                                    <span className="text-slate-400 block text-[9px]">Gross</span>
                                    <span className="font-bold">ETB {Number(cert.gross_amount).toLocaleString()}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[9px]">Retention ({cert.retention_percent}%)</span>
                                    <span className="font-bold text-amber-600">ETB {Number(cert.retention_amount).toLocaleString()}</span>
                                </div>
                                <div>
                                    <span className="text-slate-400 block text-[9px]">Net Payable</span>
                                    <span className="font-bold text-emerald-600">ETB {Number(cert.net_payable).toLocaleString()}</span>
                                </div>
                            </div>

                            {['approved', 'paid'].includes(cert.status) && (
                                <div className="flex justify-between text-[11px] text-slate-500">
                                    <span>Paid ETB {Number(cert.amount_paid ?? 0).toLocaleString()}</span>
                                    <span>Outstanding ETB {(Number(cert.net_payable) - Number(cert.amount_paid ?? 0)).toLocaleString()}</span>
                                </div>
                            )}

                            {cert.status === 'approved' && canPay && (
                                payingCert === cert.id ? (
                                    <form onSubmit={submitPayment(`/finance/subcontractor-certificates/${cert.id}/pay`)}>
                                        {paymentFields(Number(cert.net_payable) - Number(cert.amount_paid ?? 0))}
                                    </form>
                                ) : (
                                    <div className="flex justify-end"><button type="button" onClick={() => { setPayingCert(cert.id); setReleasing(false); payForm.reset(); }} className="text-[11px] font-bold text-emerald-600">Pay certificate →</button></div>
                                )
                            )}

                            {cert.status === 'rejected' && cert.rejection_reason && (
                                <p className="text-[11px] text-rose-600 dark:text-rose-400">Rejected: {cert.rejection_reason}</p>
                            )}

                            {cert.status === 'pending' && cert.can?.reject && (
                                !cert.can.approve ? (
                                    <p className="text-[11px] text-slate-500">You submitted this certificate; another approver must review it.</p>
                                ) : (
                                    <div className="flex justify-end gap-2 pt-1">
                                        <button type="button" onClick={() => rejectCertificate(cert)} className="px-3 py-1 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 font-bold text-[11px] hover:bg-rose-50 dark:hover:bg-rose-950/40">
                                            Reject
                                        </button>
                                        <button type="button" onClick={() => approveCertificate(cert)} className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]">
                                            Approve
                                        </button>
                                    </div>
                                )
                            )}
                        </div>
                    ))}
                </div>
            )}

            {canPay && Number(selectedSubForView.retention_held ?? 0) > 0 && (
                <div className="p-3.5 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 text-xs">
                    <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-800 dark:text-amber-200">Retention held: ETB {Number(selectedSubForView.retention_held).toLocaleString()}</span>
                        {!releasing && <button type="button" onClick={() => { setReleasing(true); setPayingCert(null); payForm.reset(); }} className="text-[11px] font-bold text-amber-700">Release retention →</button>}
                    </div>
                    {releasing && (
                        <form onSubmit={submitPayment(`/finance/subcontractors/${selectedSubForView.id}/retention-release`)}>
                            {paymentFields(Number(selectedSubForView.retention_held))}
                        </form>
                    )}
                </div>
            )}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-right">
                <button
                    onClick={() => setSelectedSubForView(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs"
                >
                    Close
                </button>
            </div>
        </div>
    );
}
