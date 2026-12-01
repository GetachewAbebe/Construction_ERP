import { Link } from '@inertiajs/react';
import { ArrowLeft, Edit, MapPin, PlusCircle, Receipt } from 'lucide-react';

export default function ProjectHeader({ project, setIsAddModalOpen, statusLabels }) {
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-3">
                <Link
                    href="/finance/projects"
                    className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                </Link>
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                            {project.name}
                        </h1>
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            project.status === 'in_progress'
                                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                : project.status === 'completed'
                                ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}>
                            {statusLabels[project.status] ?? project.status}
                        </span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{project.location || 'Addis Ababa HQ'}</span>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={() => setIsAddModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                >
                    <PlusCircle className="w-4 h-4" />
                    <span>Add WBS Milestone</span>
                </button>
                <Link
                    href="/finance/expenses/create"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Log Expense</span>
                </Link>
                <Link
                    href={`/finance/projects/${project.id}/cost-control`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white transition-colors"
                >
                    <span>Cost Control</span>
                </Link>
                <Link
                    href={`/finance/projects/${project.id}/edit`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit</span>
                </Link>
            </div>
        </div>
    );
}
