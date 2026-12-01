import { Search } from 'lucide-react';
import Card from '@/Components/ui/Card';
import Meter from '@/Components/ui/Meter';
import StatusBadge from '@/Components/ui/StatusBadge';
import { money } from '@/lib/format';

export default function ProjectPortfolio({
    filteredProjects = [],
    handleSort,
    projectBreakdown = [],
    projectSearch,
    selectedProjectId,
    setProjectSearch,
    setSelectedProjectId,
    setStatusFilter,
    sortBy,
    sortOrder,
    statusFilter,
}) {
    const statusPills = [
        { key: 'all', label: 'All' },
        { key: 'critical', label: 'Overrun (>90%)' },
        { key: 'caution', label: 'Caution (75–90%)' },
        { key: 'ontrack', label: 'Healthy' },
    ];

    return (
        <Card
            title="Project capital allocation, cost recovery & margin ledger"
            description="Contract commitments, disbursed actuals, casual labor, subcontracts, certified IPCs, and profit margin analysis."
            link={{ href: '/finance/projects', label: 'Projects hub' }}
            flush
        >
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium">
                    {statusPills.map((pill) => (
                        <button
                            key={pill.key}
                            type="button"
                            onClick={() => setStatusFilter(pill.key)}
                            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                                statusFilter === pill.key
                                    ? 'bg-blue-700 text-white'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            {pill.label}
                        </button>
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select
                        value={selectedProjectId}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-600 cursor-pointer"
                    >
                        <option value="all">All projects</option>
                        {projectBreakdown.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name}
                            </option>
                        ))}
                    </select>

                    <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search project or site..."
                            value={projectSearch}
                            onChange={(e) => setProjectSearch(e.target.value)}
                            className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
                        />
                    </div>
                </div>
            </div>

            {filteredProjects.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
                    No project portfolio records match your filter criteria.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
                                <th className="py-3 pl-5 pr-3 cursor-pointer select-none" onClick={() => handleSort('budget')}>
                                    Project &amp; location
                                </th>
                                <th className="py-3 px-3 cursor-pointer select-none" onClick={() => handleSort('budget')}>
                                    Contract budget {sortBy === 'budget' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="py-3 px-3 cursor-pointer select-none" onClick={() => handleSort('spent')}>
                                    Direct spend {sortBy === 'spent' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="py-3 px-3">Casual labor</th>
                                <th className="py-3 px-3">Subcontracts</th>
                                <th className="py-3 px-3 cursor-pointer select-none" onClick={() => handleSort('revenue')}>
                                    Certified IPC {sortBy === 'revenue' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="py-3 px-3 cursor-pointer select-none" onClick={() => handleSort('margin')}>
                                    Gross margin {sortBy === 'margin' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="py-3 px-3 cursor-pointer select-none min-w-[130px]" onClick={() => handleSort('burn')}>
                                    Burn {sortBy === 'burn' && (sortOrder === 'desc' ? '▼' : '▲')}
                                </th>
                                <th className="py-3 pl-3 pr-5 text-right">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredProjects.map((p) => {
                                const pct = p.usage_pct || 0;
                                const isOverrun = pct > 90;
                                const isCaution = pct > 75 && !isOverrun;
                                const isProfitable = (p.gross_profit || 0) >= 0;
                                const badgeStatus = isOverrun ? 'rejected' : isCaution ? 'pending' : 'approved';
                                const statusLabel = p.status_label || (isOverrun ? 'Critical overrun' : isCaution ? 'Caution buffer' : 'On target');

                                return (
                                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                                        <td className="py-3 pl-5 pr-3">
                                            <div className="font-medium text-slate-900 dark:text-white">
                                                {p.name}
                                            </div>
                                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                {p.location}
                                            </div>
                                        </td>
                                        <td className="py-3 px-3 tabular-nums font-medium text-slate-900 dark:text-white">
                                            {money(p.budget)}
                                        </td>
                                        <td className="py-3 px-3 tabular-nums text-slate-700 dark:text-slate-300">
                                            {money(p.spent)}
                                        </td>
                                        <td className="py-3 px-3 tabular-nums text-slate-700 dark:text-slate-300">
                                            {money(p.casual_labor || 0)}
                                        </td>
                                        <td className="py-3 px-3 tabular-nums text-slate-700 dark:text-slate-300">
                                            {money(p.subcontractor_cost || 0)}
                                        </td>
                                        <td className="py-3 px-3 tabular-nums font-medium text-slate-900 dark:text-white">
                                            {money(p.certified_revenue || 0)}
                                        </td>
                                        <td className="py-3 px-3 tabular-nums">
                                            <div className={`font-medium ${isProfitable ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                                                {money(p.gross_profit || 0)}
                                            </div>
                                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                                {p.margin_pct || 0}% margin
                                            </div>
                                        </td>
                                        <td className="py-3 px-3">
                                            <Meter value={pct} />
                                        </td>
                                        <td className="py-3 pl-3 pr-5 text-right">
                                            <StatusBadge status={badgeStatus} label={statusLabel} />
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </Card>
    );
}
