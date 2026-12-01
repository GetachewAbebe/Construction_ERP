import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    FileSpreadsheet,
    Plus,
    HardHat,
    Users,
} from 'lucide-react';
import RollAnalytics from '@/Components/Labor/MusterRolls/RollAnalytics';
import RollFilters from '@/Components/Labor/MusterRolls/RollFilters';
import RollKpis from '@/Components/Labor/MusterRolls/RollKpis';
import RollsTable from '@/Components/Labor/MusterRolls/RollsTable';

export default function Index({
    musterRolls,
    projects = [],
    stats = {
        total_disbursed: 0,
        pending_approval: 0,
        paid_rolls: 0,
        total_workers_active: 0,
        permanent_staff_monthly_payroll: 0,
        permanent_staff_count: 0,
    },
    projectLaborSpend = [],
    tradeBreakdown = [],
    filters = {},
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [projectId, setProjectId] = useState(filters.project_id || '');
    const [fromDate, setFromDate] = useState(filters.from_date || '');
    const [toDate, setToDate] = useState(filters.to_date || '');

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/labor/muster-rolls', {
            search,
            status,
            project_id: projectId,
            from_date: fromDate,
            to_date: toDate,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleClear = () => {
        setSearch('');
        setStatus('');
        setProjectId('');
        setFromDate('');
        setToDate('');
        router.get('/labor/muster-rolls');
    };

    const rolls = musterRolls?.data || [];

    const navTabs = [
        { label: 'Daily Labor Wage Sheets', href: '/labor/muster-rolls', active: true, icon: FileSpreadsheet },
        { label: 'Permanent Staff Monthly Payroll', href: '/hr/attendance/monthly-summary', active: false, icon: Users },
        { label: 'Artisans & Workers Directory', href: '/labor/workers', active: false, icon: HardHat },
    ];

    return (
        <AuthenticatedLayout title="Payroll & Labor Operations" header="Finance & Operations">
            <Head title="Daily Labor & Wage Dashboard" />

            <div className="space-y-6">
                {/* 1. Master Header with Action Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>Workforce &amp; Labor Administration</span>
                            <span>•</span>
                            <span className="text-slate-400">Payroll &amp; Wages</span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                            Site Casual Labor &amp; Daily Wage Sheets
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Daily verified attendance, skill craft wages, overtime calculations, cash payouts, and project expense posting.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <Link
                            href="/labor/workers"
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-all cursor-pointer"
                        >
                            <HardHat className="w-4 h-4 text-amber-500" />
                            <span>Workers Directory</span>
                        </Link>
                        <Link
                            href="/labor/muster-rolls/create"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Log Daily Labor Wages</span>
                        </Link>
                    </div>
                </div>

                {/* 2. Cohesive Sub-Navigation Bar */}
                <div className="p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-1 shadow-2xs w-fit">
                    {navTabs.map((tab, idx) => {
                        const Icon = tab.icon;
                        return (
                            <Link
                                key={idx}
                                href={tab.href}
                                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    tab.active
                                        ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-800/80'
                                }`}
                            >
                                <Icon className={`w-3.5 h-3.5 shrink-0 ${tab.active ? 'text-white' : 'text-slate-400'}`} />
                                <span>{tab.label}</span>
                            </Link>
                        );
                    })}
                </div>

                {/* 3. Executive KPI Dashboard Strip */}
                <RollKpis stats={stats} />

                {/* 4. Visual Analytics Section: Project Labor Allocation Donut & Trade Skills Breakdown */}
                <RollAnalytics projectLaborSpend={projectLaborSpend} stats={stats} tradeBreakdown={tradeBreakdown} />

                {/* 5. Filter Controls Form */}
                <form onSubmit={handleFilter} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                    <RollFilters
                        fromDate={fromDate}
                        handleClear={handleClear}
                        projectId={projectId}
                        projects={projects}
                        search={search}
                        setFromDate={setFromDate}
                        setProjectId={setProjectId}
                        setSearch={setSearch}
                        setStatus={setStatus}
                        status={status}
                    />
                </form>

                {/* 6. Wage Sheets Registry Table */}
                <RollsTable musterRolls={musterRolls} rolls={rolls} />
            </div>
        </AuthenticatedLayout>
    );
}
