import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import CalendarDate from '@/Components/CalendarDate';
import {
    FileSpreadsheet,
    Plus,
    Search,
    Filter,
    HardHat,
    DollarSign,
    CheckCircle2,
    Clock,
    Eye,
    Printer,
    Building2,
    Calendar,
    Users,
    Receipt,
    TrendingUp,
    Briefcase,
    Layers,
    ArrowUpRight,
} from 'lucide-react';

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

    const formatCurrency = (val) => {
        return Number(val || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    const formatShortCurrency = (val) => {
        const num = Number(val || 0);
        if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M ETB`;
        if (num >= 1000) return `${(num / 1000).toFixed(1)}k ETB`;
        return `${num.toLocaleString()} ETB`;
    };

    const navTabs = [
        { label: 'Daily Labor Wage Sheets', href: '/labor/muster-rolls', active: true, icon: FileSpreadsheet },
        { label: 'Permanent Staff Monthly Payroll', href: '/hr/attendance/monthly-summary', active: false, icon: Users },
        { label: 'Artisans & Workers Directory', href: '/labor/workers', active: false, icon: HardHat },
    ];

    const getStatusBadge = (st) => {
        switch (st) {
            case 'paid':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                        <CheckCircle2 className="w-3 h-3" /> Wages Disbursed
                    </span>
                );
            case 'approved':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        <CheckCircle2 className="w-3 h-3" /> PM Approved
                    </span>
                );
            case 'submitted':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        <Clock className="w-3 h-3" /> Pending Approval
                    </span>
                );
            case 'draft':
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        Draft
                    </span>
                );
            default:
                return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">{st}</span>;
        }
    };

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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Card 1: Total Casual Labor Paid */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Casual Labor Paid
                                </span>
                                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                                    {formatShortCurrency(stats.total_disbursed)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{stats.paid_rolls} Completed Sheets</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Expense Posted</span>
                        </div>
                    </div>

                    {/* Card 2: Permanent Staff Monthly Wage Base */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-teal-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Permanent Staff Monthly Base
                                </span>
                                <div className="text-xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                                    {formatShortCurrency(stats.permanent_staff_monthly_payroll)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{stats.permanent_staff_count || 'All'} Salaried Staff</span>
                            <Link href="/hr/attendance/monthly-summary" className="font-semibold text-teal-600 dark:text-teal-400 hover:underline">
                                Audit Payroll →
                            </Link>
                        </div>
                    </div>

                    {/* Card 3: Active Labor Force */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-indigo-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Active Site Labor Force
                                </span>
                                <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                                    {stats.total_workers_active} <span className="text-xs font-normal text-slate-400">Workers</span>
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                                <HardHat className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Masons, Carpenters &amp; Helpers</span>
                            <Link href="/labor/workers" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                                Roster →
                            </Link>
                        </div>
                    </div>

                    {/* Card 4: Pending Wage Approvals */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Pending Wage Approvals
                                </span>
                                <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                                    {stats.pending_approval} <span className="text-xs font-normal text-slate-400">Sheets</span>
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                                <Clock className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Awaiting PM / Finance Sign-off</span>
                            <span className="font-semibold text-amber-600 dark:text-amber-400">Action Queue</span>
                        </div>
                    </div>
                </div>

                {/* 4. Visual Analytics Section: Project Labor Allocation Donut & Trade Skills Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left Chart: Donut Labor Spend Allocation by Project */}
                    <div className="lg:col-span-6 h-full">
                        <DonutBreakdownChart
                            title="Labor Cost Allocation by Project Site"
                            subtitle="Disbursed casual labor cash wages mapped across construction project sites"
                            data={projectLaborSpend}
                            valueKey="total"
                            labelKey="category"
                            centerLabel="Labor Cost"
                            currency="ETB"
                            emptyMessage="No project labor disbursements recorded."
                        />
                    </div>

                    {/* Right Card: Artisan Craft & Trade Allocation */}
                    <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                        Active Craft &amp; Trade Deployment
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Headcount distribution by artisan craft and trade specialization
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
                                    {stats.total_workers_active} Active
                                </span>
                            </div>

                            <div className="space-y-3 mt-4">
                                {tradeBreakdown.map((t, idx) => {
                                    const total = stats.total_workers_active || 1;
                                    const pct = Math.round((t.total / total) * 100);
                                    return (
                                        <div key={idx} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                            <div className="flex items-center justify-between text-xs mb-1.5">
                                                <span className="font-bold text-slate-800 dark:text-slate-200">
                                                    {t.category}
                                                </span>
                                                <span className="font-mono text-[11px] font-semibold text-slate-500">
                                                    {t.total} Artisans ({pct}%)
                                                </span>
                                            </div>
                                            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-emerald-600 transition-all"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}

                                {tradeBreakdown.length === 0 && (
                                    <div className="py-6 text-center text-xs text-slate-400">
                                        No artisan trade records found.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-slate-400">Verified field attendance data feeds</span>
                            <Link href="/labor/workers" className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
                                Manage Roster Directory →
                            </Link>
                        </div>
                    </div>
                </div>

                {/* 5. Filter Controls Form */}
                <form onSubmit={handleFilter} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                        <div className="lg:col-span-2 relative">
                            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search by roll #, project, activity..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <div>
                            <select
                                value={projectId}
                                onChange={(e) => setProjectId(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="">All Project Sites</option>
                                {projects.map((p) => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="">All Statuses</option>
                                <option value="draft">Draft</option>
                                <option value="submitted">Pending Approval</option>
                                <option value="approved">Approved (Unpaid)</option>
                                <option value="paid">Paid &amp; Disbursed</option>
                            </select>
                        </div>

                        <div>
                            <input
                                type="date"
                                value={fromDate}
                                onChange={(e) => setFromDate(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                                title="From Date"
                            />
                        </div>

                        <div className="flex gap-2">
                            <button
                                type="submit"
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer"
                            >
                                <Filter className="w-3.5 h-3.5" />
                                <span>Filter</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleClear}
                                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                            >
                                Reset
                            </button>
                        </div>
                    </div>
                </form>

                {/* 6. Wage Sheets Registry Table */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                Daily Wage Ledger &amp; Cash Payouts
                            </h2>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                            Showing {rolls.length} of {musterRolls?.total || 0} sheets
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">Wage Sheet #</th>
                                    <th className="py-3 px-4">Work Date</th>
                                    <th className="py-3 px-4">Project Site</th>
                                    <th className="py-3 px-4">Activity / Description</th>
                                    <th className="py-3 px-4 text-center">Labor Count</th>
                                    <th className="py-3 px-4 text-right">Net Wages</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {rolls.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="py-10 text-center text-slate-500 dark:text-slate-400">
                                            No daily labor wage sheets recorded matching current filter criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    rolls.map((roll) => (
                                        <tr key={roll.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                            <td className="py-3.5 px-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                                <Link href={`/labor/muster-rolls/${roll.id}`} className="hover:underline">
                                                    {roll.muster_roll_no}
                                                </Link>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                                                <span className="flex items-center gap-1.5">
                                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                                    <CalendarDate date={roll.date} />
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">
                                                <span className="flex items-center gap-1.5">
                                                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                                                    {roll.project?.name || 'Project Site'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                                                {roll.title || 'Civil Works & Site Operations'}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                                                    <Users className="w-3 h-3 text-amber-500" />
                                                    {roll.total_workers} workers
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 dark:text-white font-mono">
                                                {formatCurrency(roll.total_net_amount)} ETB
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="flex flex-col gap-1">
                                                    {getStatusBadge(roll.status)}
                                                    {roll.expense_id && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-mono">
                                                            <Receipt className="w-2.5 h-2.5" /> Expense #{roll.expense?.reference_no || roll.muster_roll_no}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="inline-flex items-center gap-1">
                                                    <Link
                                                        href={`/labor/muster-rolls/${roll.id}`}
                                                        className="p-1.5 text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                                        title="View Details"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Link>
                                                    <a
                                                        href={`/labor/muster-rolls/${roll.id}/print`}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="p-1.5 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                                        title="Print Sheet"
                                                    >
                                                        <Printer className="w-4 h-4" />
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {musterRolls?.links && musterRolls.links.length > 3 && (
                        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 text-xs">
                            <span className="text-slate-500">
                                Showing {musterRolls.from || 0} to {musterRolls.to || 0} of {musterRolls.total} sheets
                            </span>
                            <div className="flex gap-1">
                                {musterRolls.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`px-3 py-1 rounded-lg border ${
                                            link.active
                                                ? 'bg-emerald-600 border-emerald-600 text-white font-bold'
                                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                                        } ${!link.url ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
