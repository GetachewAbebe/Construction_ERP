import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import CalendarDate from '@/Components/CalendarDate';
import {
    Receipt,
    PlusCircle,
    Search,
    Edit,
    Trash2,
    Eye,
    Calendar,
    DollarSign,
    Building2,
    FileText,
    FileSpreadsheet,
    Paperclip,
    TrendingUp,
    Clock,
    CheckCircle2,
    AlertCircle,
    XCircle,
    ArrowUpRight,
    PieChart,
    Filter,
} from 'lucide-react';

export default function Index({
    expenses,
    stats = {
        total_expenses: 0,
        approved_amount: 0,
        pending_amount: 0,
        pending_count: 0,
        approved_count: 0,
        rejected_count: 0,
        this_month_amount: 0,
    },
    categoryBreakdown = [],
    statusBreakdown = [],
    projects = [],
    status = '',
    projectId = '',
    q = '',
}) {
    const [search, setSearch] = useState(q);
    const [selectedStatus, setSelectedStatus] = useState(status);
    const [selectedProject, setSelectedProject] = useState(projectId);

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/finance/expenses', {
            q: search,
            status: selectedStatus,
            project_id: selectedProject,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleStatusPill = (st) => {
        setSelectedStatus(st);
        router.get('/finance/expenses', {
            q: search,
            status: st,
            project_id: selectedProject,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleClear = () => {
        setSearch('');
        setSelectedStatus('');
        setSelectedProject('');
        router.get('/finance/expenses');
    };

    const handleDelete = (id) => {
        if (confirm('Delete this expenditure entry? Budget funds will be recovered.')) {
            router.delete(`/finance/expenses/${id}`);
        }
    };

    const expenseList = expenses?.data || [];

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

    return (
        <AuthenticatedLayout title="Expenditures & Vouchers Command" header="Finance & Operations">
            <Head title="Expenditures & Payment Vouchers Dashboard" />

            <div className="space-y-6">
                {/* 1. Master Header with Action Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Treasury &amp; Disbursements</span>
                            <span>•</span>
                            <span className="text-slate-400">Expense Ledger</span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                            Site Expenditures &amp; Payment Vouchers
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Real-time tracking of procurement purchases, site logistics, material expenses, and petty cash vouchers.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <a
                            href="/finance/expenses/export"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                            title="Export all expense records to CSV"
                        >
                            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                            <span>Export CSV</span>
                        </a>

                        <Link
                            href="/finance/expenses/create"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span>Log Voucher</span>
                        </Link>
                    </div>
                </div>

                {/* 2. Executive KPI Dashboard Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Card 1: Total Recorded Expenses */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Recorded Spend
                                </span>
                                <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                                    {formatShortCurrency(stats.total_expenses)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Cumulative Ledger</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">All Vouchers</span>
                        </div>
                    </div>

                    {/* Card 2: Approved & Cleared */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Approved &amp; Disbursed
                                </span>
                                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                                    {formatShortCurrency(stats.approved_amount)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                                <CheckCircle2 className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{stats.approved_count} Vouchers Approved</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">Disbursed</span>
                        </div>
                    </div>

                    {/* Card 3: Pending Approvals */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Pending Approval Queue
                                </span>
                                <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                                    {formatShortCurrency(stats.pending_amount)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                                <Clock className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{stats.pending_count} Awaiting Sign-off</span>
                            <span className="font-semibold text-amber-600 dark:text-amber-400">Needs Review</span>
                        </div>
                    </div>

                    {/* Card 4: Current Month Run-Rate */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-purple-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Current Month Absorption
                                </span>
                                <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1">
                                    {formatShortCurrency(stats.this_month_amount)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Calendar Month Run-rate</span>
                            <span className="font-semibold text-purple-600 dark:text-purple-400">Live Pace</span>
                        </div>
                    </div>
                </div>

                {/* 3. Visual Analytics Section: Category Breakdown Donut & Voucher Status Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left Chart: Donut Breakdown by Category */}
                    <div className="lg:col-span-6 h-full">
                        <DonutBreakdownChart
                            title="Expenditure Breakdown by Category"
                            subtitle="Procurement materials, logistics, fleet, and site equipment expenditure absorption"
                            data={categoryBreakdown}
                            valueKey="total"
                            labelKey="category"
                            centerLabel="Total Spent"
                            currency="ETB"
                            emptyMessage="No categorized expenditure records found."
                        />
                    </div>

                    {/* Right Card: Voucher Audit & Status Distribution */}
                    <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                        Voucher Audit &amp; Settlement Flow
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Settlement status distribution across all logged payment vouchers
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                                    Treasury Queue
                                </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                                {/* Approved */}
                                <div
                                    onClick={() => handleStatusPill('approved')}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                        selectedStatus === 'approved'
                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 shadow-sm'
                                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:border-emerald-300'
                                    }`}
                                >
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
                                        </span>
                                        <span className="text-[11px] font-mono font-bold text-slate-500">{stats.approved_count}</span>
                                    </div>
                                    <div className="text-base font-black text-slate-900 dark:text-white font-mono mt-1">
                                        {formatShortCurrency(stats.approved_amount)}
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1">Posted to accounts</div>
                                </div>

                                {/* Pending */}
                                <div
                                    onClick={() => handleStatusPill('pending')}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                        selectedStatus === 'pending'
                                            ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 shadow-sm'
                                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:border-amber-300'
                                    }`}
                                >
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                            <Clock className="w-3.5 h-3.5" /> Pending
                                        </span>
                                        <span className="text-[11px] font-mono font-bold text-slate-500">{stats.pending_count}</span>
                                    </div>
                                    <div className="text-base font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                                        {formatShortCurrency(stats.pending_amount)}
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1">Awaiting approval</div>
                                </div>

                                {/* Rejected */}
                                <div
                                    onClick={() => handleStatusPill('rejected')}
                                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                                        selectedStatus === 'rejected'
                                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 shadow-sm'
                                            : 'bg-slate-50 dark:bg-slate-800/50 border-slate-100 dark:border-slate-800 hover:border-rose-300'
                                    }`}
                                >
                                    <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                                            <XCircle className="w-3.5 h-3.5" /> Rejected
                                        </span>
                                        <span className="text-[11px] font-mono font-bold text-slate-500">{stats.rejected_count}</span>
                                    </div>
                                    <div className="text-base font-black text-slate-700 dark:text-slate-300 font-mono mt-1">
                                        Archived
                                    </div>
                                    <div className="text-[10px] text-slate-400 mt-1">Disapproved entries</div>
                                </div>
                            </div>

                            {/* Top Spend Highlights */}
                            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                                    Prominent Expense Headings:
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {categoryBreakdown.slice(0, 4).map((c, i) => (
                                        <span
                                            key={i}
                                            className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300"
                                        >
                                            {c.category}: <strong>{formatShortCurrency(c.total)}</strong>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-slate-400">Click any status card above to quick-filter</span>
                            <button
                                type="button"
                                onClick={() => handleStatusPill('')}
                                className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                                Show All Vouchers →
                            </button>
                        </div>
                    </div>
                </div>

                {/* 4. Filter & Search Controls */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                    <form onSubmit={handleFilter} className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search by category, description, voucher reference #, or project..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            />
                        </div>

                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        >
                            <option value="">All Voucher Statuses</option>
                            <option value="approved">Approved</option>
                            <option value="pending">Pending</option>
                            <option value="rejected">Rejected</option>
                        </select>

                        <select
                            value={selectedProject}
                            onChange={(e) => setSelectedProject(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        >
                            <option value="">All Projects</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.name}
                                </option>
                            ))}
                        </select>

                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                            Apply Filters
                        </button>

                        {(search || selectedStatus || selectedProject) && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                            >
                                Reset
                            </button>
                        )}
                    </form>
                </div>

                {/* 5. Expenditures Registry Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                Detailed Expenditure Ledger
                            </h2>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                            Showing {expenseList.length} of {expenses?.total || 0} vouchers
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                                <tr>
                                    <th className="py-3.5 px-4">Expense &amp; Reference</th>
                                    <th className="py-3.5 px-4">Date</th>
                                    <th className="py-3.5 px-4">Category</th>
                                    <th className="py-3.5 px-4">Project</th>
                                    <th className="py-3.5 px-4">Amount (ETB)</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                {expenseList.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                                            No expenditures logged matching current filter criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    expenseList.map((exp) => (
                                        <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-bold text-slate-900 dark:text-white">
                                                        {exp.description || exp.category}
                                                    </span>
                                                    {exp.attachment_path && (
                                                        <Link
                                                            href={`/finance/expenses/${exp.id}`}
                                                            title="Receipt Document Attached"
                                                            className="text-blue-600 dark:text-blue-400 hover:text-blue-700 inline-flex items-center"
                                                        >
                                                            <Paperclip className="w-3.5 h-3.5" />
                                                        </Link>
                                                    )}
                                                </div>
                                                <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                                    Ref: {exp.reference_no || `EXP-${exp.id}`}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300 text-[11px]">
                                                {exp.expense_date ? <CalendarDate date={exp.expense_date} /> : '—'}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 text-[11px]">
                                                    {exp.category}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 text-xs">
                                                <div className="flex items-center gap-1">
                                                    <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                                                    <span>{exp.project ? exp.project.name : 'General Overhead'}</span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                                {formatCurrency(exp.amount)}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                    exp.status === 'approved'
                                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                                        : exp.status === 'rejected'
                                                        ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                                                        : 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                                }`}>
                                                    {exp.status || 'Pending'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <Link
                                                        href={`/finance/expenses/${exp.id}`}
                                                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                        title="Voucher"
                                                    >
                                                        <Eye className="w-4 h-4" />
                                                    </Link>
                                                    {exp.status === 'pending' && (
                                                        <>
                                                            <Link
                                                                href={`/finance/expenses/${exp.id}/edit`}
                                                                className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                                title="Edit"
                                                            >
                                                                <Edit className="w-4 h-4" />
                                                            </Link>
                                                            <button
                                                                onClick={() => handleDelete(exp.id)}
                                                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                                                title="Delete"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {expenses?.links && expenses.links.length > 3 && (
                        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                            <div>
                                Showing {expenses.from || 0} to {expenses.to || 0} of {expenses.total || 0} expenses
                            </div>
                            <div className="flex items-center gap-1">
                                {expenses.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveScroll
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                            link.active
                                                ? 'bg-blue-600 text-white'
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
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
