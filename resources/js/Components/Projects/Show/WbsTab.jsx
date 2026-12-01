import { Calendar, Layers } from 'lucide-react';
import ProjectGanttChart from '@/Components/Projects/ProjectGanttChart';
import CalendarDate from '@/Components/CalendarDate';
import MilestonesTable from '@/Components/Projects/Show/MilestonesTable';

export default function WbsTab({
    handleDeleteMilestone,
    handleOpenEdit,
    milestoneSummary,
    milestones,
    physicalProgress,
    project,
    setIsAddModalOpen,
    setQuickProgressMilestone,
    setQuickProgressValue,
    setWbsViewMode,
    wbsViewMode,
}) {
    return (
        <div className="space-y-6">
            {/* WBS View Switcher & Telemetry */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">WBS Display:</span>
                    <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-xs font-semibold">
                        <button
                            type="button"
                            onClick={() => setWbsViewMode('gantt')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
                                wbsViewMode === 'gantt'
                                    ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Gantt Schedule</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setWbsViewMode('table')}
                            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition-all cursor-pointer ${
                                wbsViewMode === 'table'
                                    ? 'bg-white dark:bg-slate-700 text-blue-900 dark:text-white shadow-xs'
                                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                        >
                            <Layers className="w-3.5 h-3.5" />
                            <span>Table Grid</span>
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                    <span><strong>{milestones.length}</strong> Phases</span>
                    <span>•</span>
                    <span><strong>{milestoneSummary.completed}</strong> Completed</span>
                    <span>•</span>
                    <span className="text-blue-900 dark:text-blue-400 font-bold">{physicalProgress}% Weighted Completion</span>
                </div>
            </div>

            {/* Interactive Gantt Schedule View */}
            {wbsViewMode === 'gantt' && (
                <ProjectGanttChart
                    milestones={milestones}
                    projectStartDate={project.start_date}
                    projectEndDate={project.end_date}
                    onEditMilestone={(m) => handleOpenEdit(m)}
                    onAdjustProgress={(m) => {
                        setQuickProgressMilestone(m);
                        setQuickProgressValue(m.progress);
                    }}
                    onAddMilestone={() => setIsAddModalOpen(true)}
                />
            )}

            {/* WBS Phase Stepper / Timeline */}
            {milestones.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                            Phase Sequence Timeline
                        </h3>
                        <span className="text-[11px] text-slate-500">
                            Sequential chronological flow
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {milestones.map((m, index) => (
                            <div
                                key={m.id}
                                className={`rounded-xl border p-3 transition-all ${
                                    m.status === 'completed'
                                        ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/20 dark:bg-emerald-950/10'
                                        : m.status === 'delayed' || m.is_overdue
                                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/20 dark:bg-rose-950/10'
                                        : m.status === 'in_progress'
                                        ? 'border-blue-300 dark:border-blue-800 bg-blue-50/20 dark:bg-blue-950/10 ring-1 ring-blue-500/20'
                                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                                }`}
                            >
                                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
                                    <span>{m.wbs_code || `P${index + 1}`}</span>
                                    <span className="font-bold text-slate-700 dark:text-slate-300">
                                        {m.progress}%
                                    </span>
                                </div>
                                <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate" title={m.title}>
                                    {m.title}
                                </h4>
                                <div className="mt-2 h-1.5 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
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
                                <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2">
                                    <span>{m.due_date ? <CalendarDate date={m.due_date} /> : 'No deadline'}</span>
                                    <span>Weight: {m.weight_pct}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Interactive Milestones Table */}
            <MilestonesTable
                handleDeleteMilestone={handleDeleteMilestone}
                handleOpenEdit={handleOpenEdit}
                milestones={milestones}
                setIsAddModalOpen={setIsAddModalOpen}
                setQuickProgressMilestone={setQuickProgressMilestone}
                setQuickProgressValue={setQuickProgressValue}
            />
        </div>
    );
}
