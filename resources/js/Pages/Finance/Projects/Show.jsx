import { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CalendarDate from '@/Components/CalendarDate';


import AddMilestoneModal from '@/Components/Projects/Show/AddMilestoneModal';
import DocumentsTab from '@/Components/Projects/Show/DocumentsTab';
import EditMilestoneModal from '@/Components/Projects/Show/EditMilestoneModal';
import ExpensesTab from '@/Components/Projects/Show/ExpensesTab';
import PerformanceKpis from '@/Components/Projects/Show/PerformanceKpis';
import ProjectHeader from '@/Components/Projects/Show/ProjectHeader';
import ProjectTabs from '@/Components/Projects/Show/ProjectTabs';
import QuickProgressModal from '@/Components/Projects/Show/QuickProgressModal';
import UploadDocumentModal from '@/Components/Projects/Show/UploadDocumentModal';
import WbsTab from '@/Components/Projects/Show/WbsTab';

export default function Show({ project, statusLabels = {} }) {
    const [activeTab, setActiveTab] = useState('wbs'); // 'wbs' | 'expenses' | 'overview' | 'documents'
    const [wbsViewMode, setWbsViewMode] = useState('gantt'); // 'gantt' | 'table'
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isDocModalOpen, setIsDocModalOpen] = useState(false);
    const [editingMilestone, setEditingMilestone] = useState(null);
    const [quickProgressMilestone, setQuickProgressMilestone] = useState(null);
    const [quickProgressValue, setQuickProgressValue] = useState(0);

    const budget = Number(project.budget) || 0;
    const expenses = project.expenses || [];
    const milestones = project.milestones || [];
    const documents = project.documents || [];
    const physicalProgress = Number(project.physical_progress_percentage) || 0;
    const milestoneSummary = project.milestone_summary || {
        total: milestones.length,
        completed: milestones.filter((m) => m.status === 'completed').length,
        in_progress: milestones.filter((m) => m.status === 'in_progress').length,
        delayed: milestones.filter((m) => m.status === 'delayed' || m.is_overdue).length,
        pending: milestones.filter((m) => m.status === 'pending').length,
    };

    const approvedSpent = expenses
        .filter((e) => e.status === 'approved')
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const pendingSpent = expenses
        .filter((e) => e.status === 'pending')
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    const remaining = Math.max(budget - (approvedSpent + pendingSpent), 0);
    const consumptionPct = budget > 0 ? Math.min(Math.round((approvedSpent / budget) * 100), 100) : 0;

    // Progress vs Burn Variance
    const progressVariance = Math.round((physicalProgress - consumptionPct) * 10) / 10;

    // Add Milestone Form
    const {
        data: addData,
        setData: setAddData,
        post: postMilestone,
        processing: addProcessing,
        errors: addErrors,
        reset: resetAddForm,
    } = useForm({
        title: '',
        wbs_code: '',
        description: '',
        start_date: '',
        due_date: '',
        progress: 0,
        weight_pct: 0,
        allocated_budget: '',
        status: 'pending',
    });

    // Edit Milestone Form
    const {
        data: editData,
        setData: setEditData,
        put: putMilestone,
        processing: editProcessing,
        reset: resetEditForm,
    } = useForm({
        title: '',
        wbs_code: '',
        description: '',
        start_date: '',
        due_date: '',
        progress: 0,
        weight_pct: 0,
        allocated_budget: '',
        status: 'pending',
    });

    const handleCreateMilestone = (e) => {
        e.preventDefault();
        postMilestone(`/finance/projects/${project.id}/milestones`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsAddModalOpen(false);
                resetAddForm();
            },
        });
    };

    // Upload Engineering Document Form
    const {
        data: docData,
        setData: setDocData,
        post: postDoc,
        processing: docProcessing,
        errors: docErrors,
        reset: resetDocForm,
    } = useForm({
        title: '',
        document_code: '',
        document_type: 'architectural',
        revision_number: 'Rev 0',
        milestone_id: '',
        file: null,
        description: '',
    });

    const handleUploadDocument = (e) => {
        e.preventDefault();
        postDoc(`/projects/${project.id}/documents`, {
            preserveScroll: true,
            onSuccess: () => {
                setIsDocModalOpen(false);
                resetDocForm();
            },
        });
    };

    const handleOpenEdit = (m) => {
        setEditingMilestone(m);
        setEditData({
            title: m.title || '',
            wbs_code: m.wbs_code || '',
            description: m.description || '',
            start_date: m.start_date ? m.start_date.substring(0, 10) : '',
            due_date: m.due_date ? m.due_date.substring(0, 10) : '',
            progress: m.progress ?? 0,
            weight_pct: m.weight_pct ?? 0,
            allocated_budget: m.allocated_budget ?? '',
            status: m.status || 'pending',
        });
    };

    const handleUpdateMilestone = (e) => {
        e.preventDefault();
        if (!editingMilestone) return;

        putMilestone(`/finance/projects/${project.id}/milestones/${editingMilestone.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setEditingMilestone(null);
                resetEditForm();
            },
        });
    };

    const handleDeleteMilestone = (milestoneId, title) => {
        if (!confirm(`Are you sure you want to remove milestone "${title}" from the WBS?`)) {
            return;
        }

        router.delete(`/finance/projects/${project.id}/milestones/${milestoneId}`, {
            preserveScroll: true,
        });
    };

    const handleSaveQuickProgress = (e) => {
        e.preventDefault();
        if (!quickProgressMilestone) return;

        router.patch(
            `/finance/projects/${project.id}/milestones/${quickProgressMilestone.id}/progress`,
            { progress: quickProgressValue },
            {
                preserveScroll: true,
                onSuccess: () => setQuickProgressMilestone(null),
            }
        );
    };

    return (
        <AuthenticatedLayout title={project.name} header="Finance & Operations">
            <Head title={`${project.name} - Project WBS & Financials`} />

            <div className="space-y-6">
                {/* Header */}
                <ProjectHeader project={project} setIsAddModalOpen={setIsAddModalOpen} statusLabels={statusLabels} />

                {/* Construction Performance KPIs: Physical vs Financial */}
                <PerformanceKpis
                    approvedSpent={approvedSpent}
                    budget={budget}
                    consumptionPct={consumptionPct}
                    milestoneSummary={milestoneSummary}
                    physicalProgress={physicalProgress}
                    progressVariance={progressVariance}
                />

                {/* Tabs Navigation */}
                <ProjectTabs
                    activeTab={activeTab}
                    documents={documents}
                    expenses={expenses}
                    milestones={milestones}
                    setActiveTab={setActiveTab}
                />

                {/* TAB 1: WORK BREAKDOWN STRUCTURE (WBS) */}
                {activeTab === 'wbs' && (
                    <WbsTab
                        handleDeleteMilestone={handleDeleteMilestone}
                        handleOpenEdit={handleOpenEdit}
                        milestoneSummary={milestoneSummary}
                        milestones={milestones}
                        physicalProgress={physicalProgress}
                        project={project}
                        setIsAddModalOpen={setIsAddModalOpen}
                        setQuickProgressMilestone={setQuickProgressMilestone}
                        setQuickProgressValue={setQuickProgressValue}
                        setWbsViewMode={setWbsViewMode}
                        wbsViewMode={wbsViewMode}
                    />
                )}

                {/* TAB 2: EXPENDITURE JOURNAL */}
                {activeTab === 'expenses' && (
                    <ExpensesTab
                        approvedSpent={approvedSpent}
                        budget={budget}
                        expenses={expenses}
                        pendingSpent={pendingSpent}
                        remaining={remaining}
                    />
                )}

                {/* TAB 3: PROJECT SCOPE & PARAMETERS */}
                {activeTab === 'overview' && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Project Metadata</h3>
                                <div className="space-y-3 text-xs">
                                    <div className="flex justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                                        <span className="text-slate-500">Site Location</span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">{project.location || '—'}</span>
                                    </div>
                                    <div className="flex justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                                        <span className="text-slate-500">Kickoff Date</span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                                            {project.start_date ? <CalendarDate date={project.start_date} /> : '—'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                                        <span className="text-slate-500">Target Handover</span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                                            {project.end_date ? <CalendarDate date={project.end_date} /> : '—'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Registry Status</span>
                                        <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">{project.status}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Contractual Scope & Description</h3>
                                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                                    {project.description || 'No detailed scope of work description provided for this project.'}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* TAB 4: ENGINEERING BLUEPRINTS & SUBMITTALS (EDMS) */}
                {activeTab === 'documents' && (
                    <DocumentsTab documents={documents} setIsDocModalOpen={setIsDocModalOpen} />
                )}
            </div>

            {/* MODAL: ADD WBS MILESTONE */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
                    <AddMilestoneModal
                        addData={addData}
                        addErrors={addErrors}
                        addProcessing={addProcessing}
                        handleCreateMilestone={handleCreateMilestone}
                        setAddData={setAddData}
                        setIsAddModalOpen={setIsAddModalOpen}
                    />
                </div>
            )}

            {/* MODAL: EDIT WBS MILESTONE */}
            {editingMilestone && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
                    <EditMilestoneModal
                        editData={editData}
                        editProcessing={editProcessing}
                        editingMilestone={editingMilestone}
                        handleUpdateMilestone={handleUpdateMilestone}
                        setEditData={setEditData}
                        setEditingMilestone={setEditingMilestone}
                    />
                </div>
            )}

            {/* MODAL: QUICK ADJUST PROGRESS */}
            {quickProgressMilestone && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
                    <QuickProgressModal
                        handleSaveQuickProgress={handleSaveQuickProgress}
                        quickProgressMilestone={quickProgressMilestone}
                        quickProgressValue={quickProgressValue}
                        setQuickProgressMilestone={setQuickProgressMilestone}
                        setQuickProgressValue={setQuickProgressValue}
                    />
                </div>
            )}

            {/* MODAL: UPLOAD PROJECT BLUEPRINT */}
            {isDocModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
                    <UploadDocumentModal
                        docData={docData}
                        docErrors={docErrors}
                        docProcessing={docProcessing}
                        handleUploadDocument={handleUploadDocument}
                        milestones={milestones}
                        project={project}
                        setDocData={setDocData}
                        setIsDocModalOpen={setIsDocModalOpen}
                    />
                </div>
            )}
        </AuthenticatedLayout>
    );
}
