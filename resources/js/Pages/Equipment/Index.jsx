import { useState, useEffect } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    PlusCircle,
    Search,
    Download,
} from 'lucide-react';
import EquipmentFormModal from '@/Components/Equipment/EquipmentFormModal';
import EquipmentLogModal from '@/Components/Equipment/EquipmentLogModal';
import FleetTotals from '@/Components/Equipment/FleetTotals';
import MachineryList from '@/Components/Equipment/MachineryList';

export default function Index({
    equipmentList,
    projects = [],
    totals = {},
    filters = {},
    canRegister = false,
    isInventoryContext = false,
}) {
    const [search, setSearch] = useState(filters.q || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const projectFilter = filters.project_id || '';

    // Form modal
    const [showFormModal, setShowFormModal] = useState(false);
    const [editingEquipment, setEditingEquipment] = useState(null);

    // Maintenance log modal
    const [showLogModal, setShowLogModal] = useState(false);
    const [selectedEquipmentForLog, setSelectedEquipmentForLog] = useState(null);

    const basePath = isInventoryContext ? '/inventory/equipment' : '/equipment';

    useEffect(() => {
        if (canRegister && typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('action') === 'register') {
                openCreate();
            }
        }
        // Once, for links that open the page with ?action=register.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [canRegister]);

    const { data, setData, post, put, reset, processing } = useForm({
        name: '',
        plate_number: '',
        type: 'Excavator',
        project_id: '',
        status: 'operational',
        operating_hours: '0',
        next_service_hours: '250',
        fuel_type: 'Diesel',
        purchase_date: '',
        purchase_cost: '',
        notes: '',
    });

    const logForm = useForm({
        log_type: 'service',
        hours_at_log: '',
        fuel_liters: '',
        cost: '0.00',
        description: '',
        logged_at: new Date().toISOString().split('T')[0],
    });

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get(basePath, {
            q: search,
            status: statusFilter,
            project_id: projectFilter,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const openCreate = () => {
        setEditingEquipment(null);
        reset();
        setShowFormModal(true);
    };

    const openEdit = (eq) => {
        setEditingEquipment(eq);
        setData({
            name: eq.name || '',
            plate_number: eq.plate_number || '',
            type: eq.type || 'Excavator',
            project_id: eq.project_id || '',
            status: eq.status || 'operational',
            operating_hours: eq.operating_hours || '0',
            next_service_hours: eq.next_service_hours || '',
            fuel_type: eq.fuel_type || 'Diesel',
            purchase_date: eq.purchase_date ? eq.purchase_date.substring(0, 10) : '',
            purchase_cost: eq.purchase_cost || '',
            notes: eq.notes || '',
        });
        setShowFormModal(true);
    };

    const openLog = (eq) => {
        setSelectedEquipmentForLog(eq);
        logForm.setData({
            log_type: 'service',
            hours_at_log: eq.operating_hours || '',
            cost: '0.00',
            description: '',
            logged_at: new Date().toISOString().split('T')[0],
        });
        setShowLogModal(true);
    };

    const handleFormSubmit = (e) => {
        e.preventDefault();
        if (editingEquipment) {
            put(`${basePath}/${editingEquipment.id}`, {
                onSuccess: () => setShowFormModal(false),
            });
        } else {
            post(basePath, {
                onSuccess: () => setShowFormModal(false),
            });
        }
    };

    const handleLogSubmit = (e) => {
        e.preventDefault();
        logForm.post(`${basePath}/${selectedEquipmentForLog.id}/logs`, {
            onSuccess: () => setShowLogModal(false),
        });
    };

    const handleDelete = (id, name) => {
        if (confirm(`Decommission machinery unit "${name}"?`)) {
            router.delete(`${basePath}/${id}`);
        }
    };

    const machines = equipmentList?.data || [];

    return (
        <AuthenticatedLayout title="Machinery Fleet" header={isInventoryContext ? "Inventory & Assets" : "Executive Fleet Telemetry"}>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                            Heavy Machinery & Plant Fleet
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Excavators, batching plants, tippers, telemetry hours, and maintenance service intervals.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <a
                            href={`${basePath}/export?q=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}&project_id=${encodeURIComponent(projectFilter)}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                            title="Export fleet records and telemetry to CSV"
                        >
                            <Download className="w-4 h-4 text-blue-600" />
                            <span>Export Telemetry</span>
                        </a>

                        {canRegister ? (
                            <button
                                onClick={openCreate}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                            >
                                <PlusCircle className="w-4 h-4" />
                                <span>Register Machinery</span>
                            </button>
                        ) : (
                            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Executive Fleet Telemetry</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Totals */}
                <FleetTotals
                    basePath={basePath}
                    projectFilter={projectFilter}
                    search={search}
                    setStatusFilter={setStatusFilter}
                    statusFilter={statusFilter}
                    totals={totals}
                />

                {/* Filters */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                    <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="relative sm:col-span-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search by machinery name, plate number, type..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-900/20"
                        >
                            <option value="">All Statuses</option>
                            <option value="operational">Operational</option>
                            <option value="service_due">⚠️ Service Due Soon (Within 25 hrs)</option>
                            <option value="maintenance">Maintenance</option>
                            <option value="breakdown">Breakdown</option>
                            <option value="idle">Idle</option>
                        </select>

                        <button
                            type="submit"
                            className="w-full py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                            Filter Fleet
                        </button>
                    </form>
                </div>

                {/* Machinery List */}
                <MachineryList
                    canRegister={canRegister}
                    handleDelete={handleDelete}
                    machines={machines}
                    openEdit={openEdit}
                    openLog={openLog}
                />

                {/* Pagination */}
                {equipmentList?.links && equipmentList.links.length > 3 && (
                    <div className="px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between text-xs text-slate-500">
                        <div>Showing {equipmentList.from || 0} to {equipmentList.to || 0} of {equipmentList.total || 0} units</div>
                        <div className="flex items-center gap-1">
                            {equipmentList.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveScroll
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                        link.active
                                            ? 'bg-blue-900 text-white'
                                            : link.url
                                            ? 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                            : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Create/Edit Modal */}
                {showFormModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                        <EquipmentFormModal
                            data={data}
                            editingEquipment={editingEquipment}
                            handleFormSubmit={handleFormSubmit}
                            processing={processing}
                            projects={projects}
                            setData={setData}
                            setShowFormModal={setShowFormModal}
                        />
                    </div>
                )}

                {/* Maintenance Log Modal */}
                {showLogModal && selectedEquipmentForLog && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
                        <EquipmentLogModal
                            handleLogSubmit={handleLogSubmit}
                            logForm={logForm}
                            selectedEquipmentForLog={selectedEquipmentForLog}
                            setShowLogModal={setShowLogModal}
                        />
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
