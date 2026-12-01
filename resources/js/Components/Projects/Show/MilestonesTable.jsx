import { Edit, Layers, PlusCircle, Sliders, Trash2 } from 'lucide-react';
import CalendarDate from '@/Components/CalendarDate';
import { getStatusBadge } from '@/Components/Projects/Show/helpers';

export default function MilestonesTable({
    handleDeleteMilestone,
    handleOpenEdit,
    milestones,
    setIsAddModalOpen,
    setQuickProgressMilestone,
    setQuickProgressValue,
}) {
    return (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Milestones & Work Breakdown Structure ({milestones.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                        Define phases, manage completion percentages, and track on-site deadlines.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer self-start sm:self-auto"
                >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>New Phase</span>
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="py-3 px-4">WBS Code & Milestone Title</th>
                            <th className="py-3 px-4">Schedule Window</th>
                            <th className="py-3 px-4">Weight %</th>
                            <th className="py-3 px-4">Allocated Budget</th>
                            <th className="py-3 px-4">Physical Completion</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {milestones.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                                    <div className="flex flex-col items-center justify-center gap-2">
                                        <Layers className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                                            No Work Breakdown Structure (WBS) phases defined.
                                        </span>
                                        <span className="text-[11px] text-slate-400 max-w-sm">
                                            Break down this project into phases (e.g. Substructure, Framing, MEP, Finishing) to track delivery.
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setIsAddModalOpen(true)}
                                            className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm cursor-pointer"
                                        >
                                            <PlusCircle className="w-3.5 h-3.5" />
                                            <span>Add First Milestone</span>
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            milestones.map((m) => (
                                <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                    <td className="py-3.5 px-4">
                                        <div className="flex items-center gap-2">
                                            {m.wbs_code && (
                                                <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                                    {m.wbs_code}
                                                </span>
                                            )}
                                            <div className="font-bold text-slate-900 dark:text-white">
                                                {m.title}
                                            </div>
                                        </div>
                                        {m.description && (
                                            <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                                                {m.description}
                                            </div>
                                        )}
                                    </td>
                                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                                        <div>{m.start_date ? <CalendarDate date={m.start_date} /> : '—'}</div>
                                        <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                            <span>due</span>
                                            {m.due_date ? <CalendarDate date={m.due_date} /> : <span>—</span>}
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">
                                        {m.weight_pct}%
                                    </td>
                                    <td className="py-3.5 px-4 font-mono text-slate-700 dark:text-slate-300">
                                        {m.allocated_budget
                                            ? `ETB ${Number(m.allocated_budget).toLocaleString(undefined, { minimumFractionDigits: 0 })}`
                                            : '—'}
                                    </td>
                                    <td className="py-3.5 px-4 w-44">
                                        <div className="flex items-center justify-between text-[11px] mb-1">
                                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                                                {m.progress}%
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setQuickProgressMilestone(m);
                                                    setQuickProgressValue(m.progress);
                                                }}
                                                className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                                            >
                                                <Sliders className="w-3 h-3" /> Adjust
                                            </button>
                                        </div>
                                        <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${
                                                    m.status === 'completed'
                                                        ? 'bg-emerald-500'
                                                        : m.status === 'delayed' || m.is_overdue
                                                        ? 'bg-rose-500'
                                                        : 'bg-blue-600'
                                                }`}
                                                style={{ width: `${m.progress}%` }}
                                            />
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-4">
                                        {getStatusBadge(m.status, m.is_overdue)}
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                        <div className="flex items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenEdit(m)}
                                                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                                                title="Edit Phase"
                                            >
                                                <Edit className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteMilestone(m.id, m.title)}
                                                className="p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-500 transition-colors cursor-pointer"
                                                title="Delete Phase"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
