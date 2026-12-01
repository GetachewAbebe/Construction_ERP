import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    UserPlus,
    HardHat,
    FileSpreadsheet,
} from 'lucide-react';
import WorkerFilters from '@/Components/Labor/Workers/WorkerFilters';
import WorkerFormModal from '@/Components/Labor/Workers/WorkerFormModal';
import WorkerMetrics from '@/Components/Labor/Workers/WorkerMetrics';
import WorkersTable from '@/Components/Labor/Workers/WorkersTable';

export default function Index({
    workers,
    projects = [],
    trades = [],
    skillLevels = {},
    stats = { total_workers: 0, active_workers: 0, total_trades: 0, avg_daily_rate: 0 },
    filters = {},
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedTrade, setSelectedTrade] = useState(filters.trade || '');
    const [selectedProjectId, setSelectedProjectId] = useState(filters.project_id || '');
    const [selectedActive, setSelectedActive] = useState(filters.is_active || '');

    // Modal state for worker registration & editing
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingWorker, setEditingWorker] = useState(null);

    const { data, setData, post, put, processing, errors, reset } = useForm({
        first_name: '',
        middle_name: '',
        last_name: '',
        phone: '',
        id_card_number: '',
        trade: trades[0] || 'Daily Laborer (Unskilled)',
        skill_level: 'unskilled',
        daily_wage_rate: '',
        overtime_hourly_rate: '',
        project_id: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        notes: '',
        is_active: true,
    });

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/labor/workers', {
            search,
            trade: selectedTrade,
            project_id: selectedProjectId,
            is_active: selectedActive,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const openCreateModal = () => {
        reset();
        setEditingWorker(null);
        setIsCreateOpen(true);
    };

    const openEditModal = (worker) => {
        setEditingWorker(worker);
        setData({
            first_name: worker.first_name,
            middle_name: worker.middle_name || '',
            last_name: worker.last_name,
            phone: worker.phone || '',
            id_card_number: worker.id_card_number || '',
            trade: worker.trade,
            skill_level: worker.skill_level || 'unskilled',
            daily_wage_rate: worker.daily_wage_rate,
            overtime_hourly_rate: worker.overtime_hourly_rate || '',
            project_id: worker.project_id || '',
            emergency_contact_name: worker.emergency_contact_name || '',
            emergency_contact_phone: worker.emergency_contact_phone || '',
            notes: worker.notes || '',
            is_active: worker.is_active,
        });
        setIsCreateOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingWorker) {
            put(`/labor/workers/${editingWorker.id}`, {
                onSuccess: () => {
                    setIsCreateOpen(false);
                    setEditingWorker(null);
                },
            });
        } else {
            post('/labor/workers', {
                onSuccess: () => {
                    setIsCreateOpen(false);
                    reset();
                },
            });
        }
    };

    const workerList = workers?.data || [];

    return (
        <AuthenticatedLayout title="Site Casual Laborers" header="Labor Force">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                            <HardHat className="w-7 h-7 text-amber-500" />
                            Site Casual Laborers & Daily Artisans
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Directory of daily temporary workers, masons, carpenters, bar benders, and site helpers.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/labor/muster-rolls"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all cursor-pointer"
                        >
                            <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                            <span>Daily Wage Sheets</span>
                        </Link>
                        <button
                            onClick={openCreateModal}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer"
                        >
                            <UserPlus className="w-4 h-4" />
                            <span>Register Worker</span>
                        </button>
                    </div>
                </div>

                {/* KPI Metrics */}
                <WorkerMetrics stats={stats} />

                {/* Filters */}
                <form onSubmit={handleFilter} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                    <WorkerFilters
                        projects={projects}
                        search={search}
                        selectedActive={selectedActive}
                        selectedProjectId={selectedProjectId}
                        selectedTrade={selectedTrade}
                        setSearch={setSearch}
                        setSelectedActive={setSelectedActive}
                        setSelectedProjectId={setSelectedProjectId}
                        setSelectedTrade={setSelectedTrade}
                        trades={trades}
                    />
                </form>

                {/* Workers Table */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
                    <WorkersTable openEditModal={openEditModal} workerList={workerList} />

                    {/* Pagination */}
                    {workers?.links && workers.links.length > 3 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                            <span className="text-slate-500">
                                Showing {workers.from || 0} to {workers.to || 0} of {workers.total} workers
                            </span>
                            <div className="flex gap-1">
                                {workers.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`px-3 py-1 rounded-lg border ${
                                            link.active
                                                ? 'bg-amber-500 border-amber-500 text-slate-950 font-bold'
                                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                        } ${!link.url ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Worker Register / Edit Modal */}
                {isCreateOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                        <WorkerFormModal
                            data={data}
                            editingWorker={editingWorker}
                            errors={errors}
                            handleSubmit={handleSubmit}
                            processing={processing}
                            projects={projects}
                            setData={setData}
                            setIsCreateOpen={setIsCreateOpen}
                            skillLevels={skillLevels}
                            trades={trades}
                        />
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
