import { Link, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    ArrowLeft,
    Printer,
    CheckCircle2,
    Clock,
    FileText,
    ExternalLink,
    Download,
} from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';

export default function Show({ expense, amountOwed = 0, canPay = false, paidBy = null }) {
    const handlePrint = () => {
        window.print();
    };

    const today = new Date().toISOString().slice(0, 10);
    const payment = useForm({ paid_at: today, payment_method: 'Cash', payment_reference: '' });
    const submitPayment = (e) => {
        e.preventDefault();
        payment.post(`/finance/expenses/${expense.id}/pay`, { preserveScroll: true });
    };
    const fieldClass = 'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-900/20';

    const voucherId = `EXP-${String(expense.id).padStart(5, '0')}`;
    const amount = Number(expense.amount) || 0;

    return (
        <AuthenticatedLayout title={`Voucher #${voucherId}`} header="Finance & Operations">
            <div className="max-w-4xl mx-auto space-y-6 print:space-y-0 print:max-w-none print:w-full print:p-0 print:m-0">
                {/* Print and Back Controls */}
                <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800 print:hidden no-print">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/finance/expenses"
                            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </Link>
                        <div>
                            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                Payment Voucher #{voucherId}
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Official electronic disbursement record and corporate treasury authorization.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={handlePrint}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                        >
                            <Printer className="w-4 h-4" />
                            <span>Print Voucher / PDF</span>
                        </button>
                    </div>
                </div>

                {/* Payment (screen only) */}
                {expense.status === 'approved' && (
                    <div className="print:hidden no-print">
                        {expense.payment_status === 'paid' ? (
                            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-xs text-emerald-800 dark:text-emerald-200 flex flex-wrap items-center gap-2">
                                <CheckCircle2 className="w-4 h-4" />
                                <strong>Paid</strong>
                                {expense.paid_at && <span>on {String(expense.paid_at).slice(0, 10)}</span>}
                                {expense.payment_method && <span>· {expense.payment_method}</span>}
                                {expense.payment_reference && <span>· ref {expense.payment_reference}</span>}
                                {paidBy && <span>· by {paidBy}</span>}
                            </div>
                        ) : canPay ? (
                            <form onSubmit={submitPayment} className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20 p-4 space-y-3">
                                <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-200">
                                    <Clock className="w-4 h-4" />
                                    Approved, awaiting payment of ETB {Number(amountOwed).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </div>
                                <div className="grid gap-3 sm:grid-cols-4">
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                        <span className="block mb-1">Paid on</span>
                                        <input type="date" required max={today} value={payment.data.paid_at} onChange={(e) => payment.setData('paid_at', e.target.value)} className={fieldClass} />
                                    </label>
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                        <span className="block mb-1">Method</span>
                                        <select value={payment.data.payment_method} onChange={(e) => payment.setData('payment_method', e.target.value)} className={fieldClass}>
                                            {['Cash', 'Bank Transfer', 'CPO', 'Cheque', 'telebirr'].map((m) => <option key={m}>{m}</option>)}
                                        </select>
                                    </label>
                                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                        <span className="block mb-1">Reference</span>
                                        <input value={payment.data.payment_reference} onChange={(e) => payment.setData('payment_reference', e.target.value)} className={fieldClass} placeholder="Cheque / TT / receipt no." />
                                    </label>
                                    <div className="flex items-end">
                                        <button type="submit" disabled={payment.processing} className="w-full px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs">
                                            Record payment
                                        </button>
                                    </div>
                                </div>
                                {Object.values(payment.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(payment.errors).join(' ')}</p>}
                            </form>
                        ) : null}
                    </div>
                )}

                {/* Voucher Card (Print-styled) */}
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-sm space-y-8 print:border-none print:shadow-none print:p-0">
                    {/* Header */}
                    <div className="flex justify-between items-start pb-6 border-b-2 border-blue-900">
                        <div>
                            <h2 className="text-xl font-black tracking-tight text-blue-900 dark:text-blue-400">
                                NATANEM ENGINEERING
                            </h2>
                            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                                Construction, General Contracting & Engineering PLC
                            </p>
                        </div>

                        <div className="text-right">
                            <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                                Payment Voucher
                            </span>
                            <div className="font-mono font-bold text-sm text-slate-900 dark:text-white mt-1">
                                #{voucherId}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                                {expense.expense_date ? <CalendarDate date={expense.expense_date} /> : '—'}
                            </div>
                        </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                Project / Cost Center
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white text-sm">
                                {expense.project ? expense.project.name : 'Corporate Overhead / HQ'}
                            </span>
                        </div>

                        <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                Expense Category
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white text-sm">
                                {expense.category}
                            </span>
                        </div>

                        <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                Prepared / Requested By
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white text-sm">
                                {expense.user?.name || 'Staff Member'}
                            </span>
                        </div>

                        <div className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                Authorization Status
                            </span>
                            <span className={`font-bold text-sm uppercase ${
                                expense.status === 'approved'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : expense.status === 'rejected'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-amber-600 dark:text-amber-400'
                            }`}>
                                {expense.status}
                            </span>
                        </div>
                    </div>

                    {/* Justification Box */}
                    <div className="p-5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                            Expenditure Description & Justification
                        </span>
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                            {expense.description || 'Payment disbursed for project operations and site procurement requirements.'}
                        </p>
                    </div>

                    {/* Receipt / Invoice Attachment Card */}
                    {expense.attachment_path && (
                        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Official Receipt / Invoice Evidence
                                </span>
                                <a
                                    href={expense.attachment_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                    <span>Open Original</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            </div>

                            {/\.(jpg|jpeg|png|webp)$/i.test(expense.attachment_path) ? (
                                <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 max-h-80 flex items-center justify-center">
                                    <img
                                        src={expense.attachment_url}
                                        alt="Expense Receipt"
                                        className="max-h-80 w-auto object-contain rounded-lg"
                                    />
                                </div>
                            ) : (
                                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <div className="font-bold text-xs text-slate-900 dark:text-white">
                                                Invoice Document (PDF)
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                                Electronic verification attachment
                                            </div>
                                        </div>
                                    </div>
                                    <a
                                        href={expense.attachment_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        download
                                        className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Download</span>
                                    </a>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Total Disbursed Summary Banner */}
                    <div className="p-6 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border-2 border-blue-200 dark:border-blue-800 flex items-center justify-between">
                        <div>
                            <span className="text-xs font-bold text-blue-900 dark:text-blue-300 uppercase tracking-wider block">
                                Total Disbursed Amount
                            </span>
                            <span className="text-[11px] text-blue-700 dark:text-blue-400">
                                Ethiopian Birr (ETB)
                            </span>
                        </div>
                        <div className="text-2xl sm:text-3xl font-black text-blue-900 dark:text-white font-mono">
                            ETB {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                    </div>

                    {/* Signatures */}
                    <div className="grid grid-cols-3 gap-6 pt-10">
                        <div className="border-t border-slate-300 dark:border-slate-700 pt-3 text-center">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                Prepared By
                            </span>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white mt-1 block">
                                {expense.user?.name || 'Authorized Staff'}
                            </span>
                        </div>

                        <div className="border-t border-slate-300 dark:border-slate-700 pt-3 text-center">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                Verified / Checked By
                            </span>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white mt-1 block">
                                Internal Auditor
                            </span>
                        </div>

                        <div className="border-t border-slate-300 dark:border-slate-700 pt-3 text-center">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                Approved By
                            </span>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white mt-1 block">
                                {expense.approved_by?.name || 'Managing Director'}
                            </span>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="text-center pt-6 border-t border-dashed border-slate-200 dark:border-slate-800 text-[10px] text-slate-400">
                        Generated electronically by Natanem Engineering ERP System · Valid without physical alteration.
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
