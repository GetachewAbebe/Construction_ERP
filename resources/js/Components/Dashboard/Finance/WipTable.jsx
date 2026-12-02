import { Link } from '@inertiajs/react';
import { AlertTriangle } from 'lucide-react';
import EmptyState from '@/Components/ui/EmptyState';
import Meter from '@/Components/ui/Meter';
import { shortMoney } from '@/lib/format';

const signed = (value) => (value > 0 ? `+${shortMoney(value)}` : shortMoney(value));

function Billing({ value }) {
    if (value === null) return <span className="text-slate-400">—</span>;
    if (Math.abs(value) < 1) return <span className="text-slate-500 dark:text-slate-400">Even</span>;

    return (
        <span className="whitespace-nowrap">
            <span className="tabular-nums font-semibold text-slate-900 dark:text-white">{signed(value)}</span>
            <span className="block text-xs text-slate-500 dark:text-slate-400">{value > 0 ? 'billed ahead' : 'work not billed'}</span>
        </span>
    );
}

/**
 * Work-in-progress schedule: per open project, cost against the estimate at completion,
 * billing against the value of work done, and the margin the job is heading for.
 */
export default function WipTable({ projects }) {
    if (projects.length === 0) {
        return <EmptyState>No projects are open.</EmptyState>;
    }

    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[60rem] text-sm">
                <thead>
                    <tr className="border-y border-slate-100 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                        <th className="px-5 py-2 font-medium">Project</th>
                        <th className="px-3 py-2 font-medium text-right">Contract</th>
                        <th className="px-3 py-2 font-medium text-right" title="Cost posted to the ledger">Cost to date</th>
                        <th className="px-3 py-2 font-medium text-right" title="Open purchase orders, uncertified subcontract balance and approved unpaid wages">Committed</th>
                        <th className="px-3 py-2 font-medium text-right" title="The larger of the revised budget and cost to date plus commitments">Est. total cost</th>
                        <th className="px-3 py-2 font-medium min-w-36" title="Cost to date over estimated total cost">Complete</th>
                        <th className="px-3 py-2 font-medium text-right" title="Billed to date less the contract value of the work done">Over / under billed</th>
                        <th className="px-5 py-2 font-medium text-right" title="Contract less estimated total cost">Projected margin</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {projects.map((project) => {
                        const losing = project.projectedMargin !== null && project.projectedMargin < 0;
                        return (
                            <tr key={project.id} className="align-top">
                                <td className="px-5 py-3">
                                    <Link href={`/finance/projects/${project.id}/cost-control`} className="font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400">{project.name}</Link>
                                    <div className="text-slate-500 dark:text-slate-400">{[project.location, project.status].filter(Boolean).join(' · ')}</div>
                                    {project.overBudget && (
                                        <div className="mt-0.5 flex items-center gap-1 text-slate-700 dark:text-slate-300">
                                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" aria-hidden /> Over budget
                                        </div>
                                    )}
                                </td>
                                <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">
                                    {project.contract === null ? <span className="text-slate-500 dark:text-slate-400">Not set</span> : shortMoney(project.contract)}
                                </td>
                                <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{shortMoney(project.cost)}</td>
                                <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-300">{shortMoney(project.committed)}</td>
                                <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap">{shortMoney(project.estimate)}</td>
                                <td className="px-3 py-3">
                                    <Meter value={project.percentComplete} label={`${project.name}: percent complete by cost`} />
                                    {project.physicalProgress !== null && (
                                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{Math.round(project.physicalProgress)}% by milestones</div>
                                    )}
                                </td>
                                <td className="px-3 py-3 text-right"><Billing value={project.overUnderBilled} /></td>
                                <td className={`px-5 py-3 text-right tabular-nums whitespace-nowrap font-semibold ${losing ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                                    {project.projectedMargin === null ? <span className="font-normal text-slate-400">—</span> : shortMoney(project.projectedMargin)}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
