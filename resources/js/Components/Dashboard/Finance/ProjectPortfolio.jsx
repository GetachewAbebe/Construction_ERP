import { Briefcase, Building2, Search } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { formatCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function ProjectPortfolio({
    filteredProjects,
    handleSort,
    projectBreakdown,
    projectSearch,
    selectedProjectId,
    setProjectSearch,
    setSelectedProjectId,
    setStatusFilter,
    sortBy,
    sortOrder,
    statusFilter,
}) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
                <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-emerald-600" />
                        <span>Project Capital Allocation, Cost Recovery &amp; Margin Ledger</span>
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Contract commitments, disbursed actuals, casual labor, subcontracts, certified IPCs, and profit margin analysis.
                    </p>
                </div>

                {/* FILTERS & SEARCH CONTROLS */}
                <div className="flex flex-wrap items-center gap-3">
                    {/* Status Filter Pills */}
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
                        <button
                            onClick={() => setStatusFilter('all')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                statusFilter === 'all'
                                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900'
                            }`}
                        >
                            All
                        </button>
                        <button
                            onClick={() => setStatusFilter('critical')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                statusFilter === 'critical'
                                    ? 'bg-rose-500 text-white shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-rose-600'
                            }`}
                        >
                            Overrun (&gt;90%)
                        </button>
                        <button
                            onClick={() => setStatusFilter('caution')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                statusFilter === 'caution'
                                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-amber-600'
                            }`}
                        >
                            Caution (75-90%)
                        </button>
                        <button
                            onClick={() => setStatusFilter('ontrack')}
                            className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                statusFilter === 'ontrack'
                                    ? 'bg-emerald-500 text-white shadow-xs'
                                    : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600'
                            }`}
                        >
                            Healthy
                        </button>
                    </div>

                    {/* Project Selector Dropdown */}
                    <select
                        value={selectedProjectId}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                    >
                        <option value="all">All Projects</option>
                        {projectBreakdown.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                            </option>
                        ))}
                    </select>

                    {/* Search Bar */}
                    <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search project or site..."
                            value={projectSearch}
                            onChange={(e) => setProjectSearch(e.target.value)}
                            className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                    </div>

                    <Link
                        href="/finance/projects"
                        className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
                    >
                        Projects Hub &rarr;
                    </Link>
                </div>
            </div>

            {filteredProjects.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                    No project portfolio records match your filter criteria.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                                <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('budget')}>
                                    Project &amp; Location
                                </th>
                                <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('budget')}>
                                    Contract Budget {sortBy === 'budget' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('spent')}>
                                    Direct Spend {sortBy === 'spent' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="pb-3 font-bold">Casual Labor</th>
                                <th className="pb-3 font-bold">Subcontracts</th>
                                <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('revenue')}>
                                    Certified IPC {sortBy === 'revenue' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('margin')}>
                                    Gross Margin {sortBy === 'margin' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('burn')}>
                                    Burn Gauge {sortBy === 'burn' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="pb-3 font-bold text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {filteredProjects.map((p) => {
                                const pct = p.usage_pct || 0;
                                const isOverrun = pct > 90;
                                const isCaution = pct > 75 && !isOverrun;
                                const isProfitable = (p.gross_profit || 0) >= 0;

                                return (
                                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="py-3 pr-3">
                                            <div className="font-bold text-slate-900 dark:text-white">
                                                {p.name}
                                            </div>
                                            <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                <Building2 className="w-3 h-3 text-slate-400" />
                                                <span>{p.location}</span>
                                            </div>
                                        </td>
                                        <td className="py-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                                            {formatCurrency(p.budget)}
                                        </td>
                                        <td className="py-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                                            {formatCurrency(p.spent)}
                                        </td>
                                        <td className="py-3 font-mono font-semibold text-purple-600 dark:text-purple-400">
                                            {formatCurrency(p.casual_labor || 0)}
                                        </td>
                                        <td className="py-3 font-mono font-semibold text-teal-600 dark:text-teal-400">
                                            {formatCurrency(p.subcontractor_cost || 0)}
                                        </td>
                                        <td className="py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                            {formatCurrency(p.certified_revenue || 0)}
                                        </td>
                                        <td className="py-3 font-mono">
                                            <div className={`font-bold ${isProfitable ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                                {formatCurrency(p.gross_profit || 0)}
                                            </div>
                                            <div className="text-[10px] text-slate-400">
                                                {p.margin_pct || 0}% margin
                                            </div>
                                        </td>
                                        <td className="py-3 min-w-[120px]">
                                            <div className="flex items-center justify-between text-[10px] font-mono mb-1 text-slate-500">
                                                <span>{pct}%</span>
                                            </div>
                                            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                <div
                                                    className={`h-full rounded-full ${
                                                        isOverrun
                                                            ? 'bg-rose-500'
                                                            : isCaution
                                                            ? 'bg-amber-500'
                                                            : 'bg-emerald-500'
                                                    }`}
                                                    style={{ width: `${Math.min(100, pct)}%` }}
                                                />
                                            </div>
                                        </td>
                                        <td className="py-3 text-right">
                                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                isOverrun
                                                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60'
                                                    : isCaution
                                                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60'
                                                    : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60'
                                            }`}>
                                                {p.status_label || (isOverrun ? 'Critical Overrun' : (isCaution ? 'Caution Buffer' : 'On Target'))}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
