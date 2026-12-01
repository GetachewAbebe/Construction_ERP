import { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    PlusCircle,
    Search,
} from 'lucide-react';
import CreateSubcontractorModal from '@/Components/Contracts/CreateSubcontractorModal';
import SubcontractorCards from '@/Components/Contracts/SubcontractorCards';
import SubcontractorDetailModal from '@/Components/Contracts/SubcontractorDetailModal';
import SubcontractorMetrics from '@/Components/Contracts/SubcontractorMetrics';
import SubmitCertificateModal from '@/Components/Contracts/SubmitCertificateModal';

export default function Index({
    subcontractors,
    projects = [],
    totals = {},
    filters = {},
    costCodes = [],
    canPay = false,
}) {
    const today = new Date().toISOString().slice(0, 10);
    const payForm = useForm({ amount: '', payment_date: today, payment_method: 'Bank Transfer', reference: '', withholding_rate: '' });
    const [payingCert, setPayingCert] = useState(null);
    const [releasing, setReleasing] = useState(false);
    const submitPayment = (url) => (e) => {
        e.preventDefault();
        payForm.post(url, { preserveScroll: true, onSuccess: () => { payForm.reset(); setPayingCert(null); setReleasing(false); setSelectedSubForView(null); } });
    };
    const fieldCls = 'px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]';
    const paymentFields = (max) => (
        <div className="grid grid-cols-2 gap-2 pt-2">
            <input type="number" min="0.01" step="0.01" max={max} required value={payForm.data.amount} onChange={(e) => payForm.setData('amount', e.target.value)} placeholder={`Amount (max ${Number(max).toLocaleString()})`} className={`${fieldCls} font-mono`} aria-label="Amount" />
            <input type="date" required max={today} value={payForm.data.payment_date} onChange={(e) => payForm.setData('payment_date', e.target.value)} className={fieldCls} aria-label="Payment date" />
            <select value={payForm.data.payment_method} onChange={(e) => payForm.setData('payment_method', e.target.value)} className={fieldCls} aria-label="Method">
                {['Bank Transfer', 'CPO', 'Cheque', 'Cash'].map((m) => <option key={m}>{m}</option>)}
            </select>
            <input type="number" min="0" max="100" step="0.01" value={payForm.data.withholding_rate} onChange={(e) => payForm.setData('withholding_rate', e.target.value)} placeholder="WHT % (auto 2%)" className={fieldCls} aria-label="Withholding rate" />
            <input value={payForm.data.reference} onChange={(e) => payForm.setData('reference', e.target.value)} placeholder="Reference" className={`${fieldCls} col-span-2`} aria-label="Reference" />
            {Object.values(payForm.errors).length > 0 && <p className="col-span-2 text-[11px] text-rose-600">{Object.values(payForm.errors).join(' ')}</p>}
            <button type="submit" disabled={payForm.processing} className="col-span-2 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]">Record payment</button>
        </div>
    );
    const approveCertificate = (cert) => {
        if (!confirm(`Approve certificate #${cert.certificate_number} for net ETB ${Number(cert.net_payable).toLocaleString()}? It will be posted to the ledger.`)) return;
        router.post(`/contracts/certificates/${cert.id}/approve`, {}, { preserveScroll: true, onSuccess: () => setSelectedSubForView(null) });
    };

    const rejectCertificate = (cert) => {
        const reason = window.prompt(`Reason for rejecting certificate #${cert.certificate_number}?`);
        if (!reason) return;
        router.post(`/contracts/certificates/${cert.id}/reject`, { rejection_reason: reason }, { preserveScroll: true, onSuccess: () => setSelectedSubForView(null) });
    };

    const [search, setSearch] = useState(filters.q || '');
    const [projectFilter, setProjectFilter] = useState(filters.project_id || '');
    const statusFilter = filters.status || '';

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedSubForCert, setSelectedSubForCert] = useState(null);
    const [selectedSubForView, setSelectedSubForView] = useState(null);

    // Form: Create Subcontractor
    const createForm = useForm({
        project_id: projects.length > 0 ? projects[0].id : '',
        project_cost_code_id: '',
        name: '',
        trade: 'Masonry & Concrete Works',
        contract_number: '',
        contract_sum: '',
        contact_person: '',
        phone: '',
        email: '',
        notes: '',
    });

    // Form: Issue Interim Payment Certificate (IPC)
    const certForm = useForm({
        period_start: new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().split('T')[0],
        period_end: new Date().toISOString().split('T')[0],
        work_description: '',
        gross_amount: '',
        retention_percent: '5.00',
    });

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/contracts/subcontractors', {
            q: search,
            project_id: projectFilter,
            status: statusFilter,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        createForm.post('/contracts/subcontractors', {
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
            },
        });
    };

    const handleCertSubmit = (e) => {
        e.preventDefault();
        if (!selectedSubForCert) return;
        certForm.post(`/contracts/subcontractors/${selectedSubForCert.id}/certificates`, {
            onSuccess: () => {
                setSelectedSubForCert(null);
                certForm.reset();
            },
        });
    };

    const subList = subcontractors?.data || [];

    // Live calculation for certificate modal
    const grossVal = parseFloat(certForm.data.gross_amount) || 0;
    const retentionRate = parseFloat(certForm.data.retention_percent) || 0;
    const computedRetention = (grossVal * (retentionRate / 100));
    const computedNet = Math.max(0, grossVal - computedRetention);

    return (
        <AuthenticatedLayout title="Subcontractor & Progress Billing" header="Contracts & Finance">
            <Head title="Subcontractors & Trade Contracts" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                            Subcontractor Contracts & Work Measurement
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Manage specialty trade contracts, cumulative work certifications, and contractual retention deductions.
                        </p>
                    </div>

                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-colors cursor-pointer self-start sm:self-auto"
                    >
                        <PlusCircle className="w-4 h-4" />
                        <span>Register Trade Contract</span>
                    </button>
                </div>

                {/* Metric Strip */}
                <SubcontractorMetrics totals={totals} />

                {/* Filters */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                    <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="relative sm:col-span-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search by contractor name, trade, contract number..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                            />
                        </div>

                        <select
                            value={projectFilter}
                            onChange={(e) => setProjectFilter(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        >
                            <option value="">All Projects</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>

                        <button
                            type="submit"
                            className="w-full py-2 rounded-xl bg-slate-900 hover:bg-black text-white dark:bg-slate-800 dark:hover:bg-slate-700 font-bold text-xs transition-colors cursor-pointer"
                        >
                            Filter Contracts
                        </button>
                    </form>
                </div>

                {/* Subcontractors Cards Grid */}
                <SubcontractorCards
                    setSelectedSubForCert={setSelectedSubForCert}
                    setSelectedSubForView={setSelectedSubForView}
                    subList={subList}
                />

                {/* Create Subcontractor Modal */}
                {showCreateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                        <CreateSubcontractorModal
                            costCodes={costCodes}
                            createForm={createForm}
                            handleCreateSubmit={handleCreateSubmit}
                            projects={projects}
                            setShowCreateModal={setShowCreateModal}
                        />
                    </div>
                )}

                {/* Issue Interim Payment Certificate Modal */}
                {selectedSubForCert && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                        <SubmitCertificateModal
                            certForm={certForm}
                            computedNet={computedNet}
                            computedRetention={computedRetention}
                            grossVal={grossVal}
                            handleCertSubmit={handleCertSubmit}
                            retentionRate={retentionRate}
                            selectedSubForCert={selectedSubForCert}
                            setSelectedSubForCert={setSelectedSubForCert}
                        />
                    </div>
                )}

                {/* View Past Certificates Modal */}
                {selectedSubForView && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                        <SubcontractorDetailModal
                            approveCertificate={approveCertificate}
                            canPay={canPay}
                            payForm={payForm}
                            payingCert={payingCert}
                            paymentFields={paymentFields}
                            rejectCertificate={rejectCertificate}
                            releasing={releasing}
                            selectedSubForView={selectedSubForView}
                            setPayingCert={setPayingCert}
                            setReleasing={setReleasing}
                            setSelectedSubForView={setSelectedSubForView}
                            submitPayment={submitPayment}
                        />
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
