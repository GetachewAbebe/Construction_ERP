import { Link } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import EmptyState from '@/Components/ui/EmptyState';
import Meter from '@/Components/ui/Meter';
import { percent, shortMoney } from '@/lib/format';

export default function ProjectTable({ projects }) {
    if (projects.length === 0) {
        return <EmptyState>No projects are running.</EmptyState>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
                <thead>
                    <tr className="border-y border-slate-100 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                        <th className="px-5 py-2 font-medium">Project</th>
                        <th className="px-3 py-2 font-medium text-right">Budget</th>
                        <th className="px-3 py-2 font-medium text-right">Spent</th>
                        <th className="px-3 py-2 font-medium min-w-40">Budget used</th>
                        <th className="px-5 py-2 font-medium min-w-40">Work done</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {projects.map((project) => (
                        <tr key={project.id}>
                            <td className="px-5 py-3">
                                <Link href={`/finance/projects/${project.id}`} className="font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400">{project.name}</Link>
                                <div className="text-slate-500 dark:text-slate-400">
                                    {[project.location, project.status].filter(Boolean).join(' · ')}
                                </div>
                                {project.overdueMilestones > 0 && (
                                    <div className="mt-0.5 flex items-center gap-1 text-slate-700 dark:text-slate-300">
                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden />
                                        {project.overdueMilestones} overdue {project.overdueMilestones === 1 ? 'milestone' : 'milestones'}
                                    </div>
                                )}
                            </td>
                            <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{shortMoney(project.budget)}</td>
                            <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{shortMoney(project.spent)}</td>
                            <td className="px-3 py-3"><Meter value={percent(project.spent, project.budget)} label={`${project.name}: budget used`} /></td>
                            <td className="px-5 py-3">
                                {project.progress === null
                                    ? <span className="text-slate-500 dark:text-slate-400">No milestones</span>
                                    : <Meter value={project.progress} label={`${project.name}: work done`} />}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
