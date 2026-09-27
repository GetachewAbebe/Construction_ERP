import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import {
    Briefcase,
    PlusCircle,
    Search,
    MapPin,
    Calendar,
    DollarSign,
    Edit,
    Trash2,
    Eye,
    TrendingUp,
    Building2,
    CheckCircle2,
    Clock,
    FileSpreadsheet,
    FileText,
    ArrowUpRight,
    PieChart,
    Layers,
    Receipt,
} from 'lucide-react';

export default function Index({
    projects,
    stats = {
        total_budget: 0,
        total_approved_spending: 0,
        burn_rate_pct: 0,
        active_projects: 0,
        completed_projects: 0,
        total_projects: 0,
        total_certified: 0,
    },
    budgetDistribution = [],
    statusBreakdown = [],
    status = '',
    q = '',
}) {
    const [search, setSearch] = useState(q);
    const [projectStatus, setProjectStatus] = useState(status);

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/finance/projects', {
            q: search,
            status: projectStatus,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleClear = () => {
        setSearch('');
        setProjectStatus('');
        router.get('/finance/projects');
    };

    const handleDelete = (id, name) => {
        if (confirm(`Are you sure you want to remove project "${name}"? All associated budget tracking will be archived.`)) {
            router.delete(`/finance/projects/${id}`);
        }
    };

    const projectList = projects?.data || [];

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
        { label: 'Projects Portfolio', href: '/finance/projects', active: true, icon: Building2 },
        { label: 'Client IPC Certificates', href: '/finance/client-certificates', active: false, icon: FileText },
        { label: 'Subcontracts & Trades', href: '/contracts/subcontractors', active: false, icon: Briefcase },
    ];

    return (
        <AuthenticatedLayout title="Projects & Billing Dashboard" header="Finance & Operations">
            <Head title="Projects & Capital Budgets Dashboard" />

            <div className="space-y-6">
                {/* 1. Master Header with Action Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                            <Building2 className="w-3.5 h-3.5" />
                            <span>Projects &amp; Infrastructure Operations</span>
                            <span>•</span>
                            <span className="text-slate-400">Capital Portfolio</span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                            Construction Projects &amp; Billing Command
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Capital budget allocation, site locations, execution timelines, and live cost absorption.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <Link
                            href="/finance/projects/create"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span>Initialize Project</span>
                        </Link>
                    </div>
                </div>

                {/* 2. Cohesive Domain Sub-Navigation */}
                <div className="p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center gap-1 shadow-2xs w-fit">
                    {navTabs.map((tab, idx) => {
                        const Icon = tab.icon;
                        return (
                            <Link
                                key={idx}
                                href={tab.href}
                                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    tab.active
                                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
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
                    {/* Card 1: Total Portfolio Budget */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Capital Budget
                                </span>
                                <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                                    {formatShortCurrency(stats.total_budget)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{stats.total_projects} Contracted Sites</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">100% Capital Pool</span>
                        </div>
                    </div>

                    {/* Card 2: Approved Spend Absorption */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Approved Spend Absorbed
                                </span>
                                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                                    {formatShortCurrency(stats.total_approved_spending)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Portfolio Burn Rate</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">{stats.burn_rate_pct}% Absorbed</span>
                        </div>
                    </div>

                    {/* Card 3: Active Construction Sites */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Active Sites Underway
                                </span>
                                <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                                    {stats.active_projects} <span className="text-xs font-normal text-slate-400">Active</span>
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                                <Building2 className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{stats.completed_projects} Completed</span>
                            <span className="font-semibold text-amber-600 dark:text-amber-400">In Execution</span>
                        </div>
                    </div>

                    {/* Card 4: Certified Client Billings */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-purple-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Certified Progress Billings
                                </span>
                                <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1">
                                    {formatShortCurrency(stats.total_certified)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                                <Receipt className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Client IPC Value</span>
                            <Link href="/finance/client-certificates" className="font-semibold text-purple-600 dark:text-purple-400 hover:underline">
                                View IPCs →
                            </Link>
                        </div>
                    </div>
                </div>

                {/* 4. Visual Analytics Section: Budget Distribution Chart & Project Burn Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Left Chart: Donut Budget Allocation */}
                    <div className="lg:col-span-6 h-full">
                        <DonutBreakdownChart
                            title="Capital Budget Allocation by Site"
                            subtitle="Contracted financial capital distributed across registered enterprise projects"
                            data={budgetDistribution}
                            valueKey="total"
                            labelKey="category"
                            centerLabel="Budget"
                            currency="ETB"
                            emptyMessage="No project budget data registered."
                        />
                    </div>

                    {/* Right Chart / Health Card: Execution & Burn Rate Summary */}
                    <div className="lg:col-span-6 rounded-2xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-3">
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                        Site Budget Consumption Health
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-0.5">
                                        Active budget burn across prominent project sites
                                    </p>
                                </div>
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                                    Live Ledger
                                </span>
                            </div>

                            <div className="space-y-3.5 mt-4">
                                {projectList.slice(0, 4).map((p) => {
                                    const budget = Number(p.budget) || 0;
                                    const spent = Number(p.total_approved_spending) || 0;
                                    const pct = budget > 0 ? Math.min(Math.round((spent / budget) * 100), 100) : 0;

                                    return (
                                        <div key={p.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                            <div className="flex items-center justify-between text-xs mb-1.5">
                                                <div className="font-bold text-slate-800 dark:text-slate-200 truncate pr-2">
                                                    {p.name}
                                                </div>
                                                <div className="font-mono text-[11px] font-semibold text-slate-500 shrink-0">
                                                    {formatShortCurrency(spent)} / {formatShortCurrency(budget)}
                                                </div>
                                            </div>
                                            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full transition-all ${
                                                        pct > 90 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-blue-600'
                                                    }`}
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                                                <span>Location: {p.location || 'Site Base'}</span>
                                                <span className="font-bold font-mono">{pct}% Burned</span>
                                            </div>
                                        </div>
                                    );
                                })}

                                {projectList.length === 0 && (
                                    <div className="py-6 text-center text-xs text-slate-400">
                                        No project records available for consumption tracking.
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                            <span className="text-slate-400">Project status: {stats.active_projects} active / {stats.completed_projects} finished</span>
                            <Link href="/finance/client-certificates" className="font-bold text-blue-600 dark:text-blue-400 hover:underline">
                                Progress Billings →
                            </Link>
                        </div>
                    </div>
                </div>

                {/* 5. Filter & Search Form */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                    <form onSubmit={handleFilter} className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                placeholder="Search by project name, site location, or reference..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                            />
                        </div>

                        <select
                            value={projectStatus}
                            onChange={(e) => setProjectStatus(e.target.value)}
                            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                        >
                            <option value="">All Project Statuses</option>
                            <option value="Planned">Planned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="On Hold">On Hold</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>

                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors cursor-pointer"
                        >
                            Apply Filters
                        </button>

                        {(search || projectStatus) && (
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

                {/* 6. Projects Registry Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                                Project Sites Directory &amp; Capital Balances
                            </h2>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                            Showing {projectList.length} of {projects?.total || 0} sites
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                                <tr>
                                    <th className="py-3.5 px-4">Project & Location</th>
                                    <th className="py-3.5 px-4">Status</th>
                                    <th className="py-3.5 px-4">Budget (ETB)</th>
                                    <th className="py-3.5 px-4">Approved Spending</th>
                                    <th className="py-3.5 px-4">Consumption</th>
                                    <th className="py-3.5 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                {projectList.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-10 text-center text-slate-400 text-xs">
                                            No project records matching current filter criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    projectList.map((p) => {
                                        const budget = Number(p.budget) || 0;
                                        const spent = Number(p.total_approved_spending) || 0;
                                        const pct = budget > 0 ? Math.min(Math.round((spent / budget) * 100), 100) : 0;

                                        return (
                                            <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                <td className="py-3.5 px-4">
                                                    <div className="font-bold text-slate-900 dark:text-white">
                                                        {p.name}
                                                    </div>
                                                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5">
                                                        <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                                                        <span>{p.location || 'Location Unspecified'}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                        p.status === 'In Progress'
                                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                                            : p.status === 'Completed'
                                                            ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                                                            : p.status === 'On Hold'
                                                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                                    }`}>
                                                        {p.status || 'Active'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                                                    {formatCurrency(budget)}
                                                </td>
                                                <td className="py-3.5 px-4 font-mono font-semibold text-slate-600 dark:text-slate-300">
                                                    {formatCurrency(spent)}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="w-28">
                                                        <div className="flex justify-between text-[10px] font-mono text-slate-500 mb-1">
                                                            <span>{pct}%</span>
                                                        </div>
                                                        <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all ${
                                                                    pct > 90 ? 'bg-rose-500' : pct > 70 ? 'bg-amber-500' : 'bg-blue-600'
                                                                }`}
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <Link
                                                            href={`/finance/projects/${p.id}`}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                            title="Details & Expenses"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </Link>
                                                        <Link
                                                            href={`/finance/projects/${p.id}/edit`}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                                            title="Edit"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </Link>
                                                        <button
                                                            onClick={() => handleDelete(p.id, p.name)}
                                                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {projects?.links && projects.links.length > 3 && (
                        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                            <div>
                                Showing {projects.from || 0} to {projects.to || 0} of {projects.total || 0} projects
                            </div>
                            <div className="flex items-center gap-1">
                                {projects.links.map((link, idx) => (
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
