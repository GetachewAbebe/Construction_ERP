import { Archive, CheckCircle2, Clock, FileText } from 'lucide-react';

export default function DocumentMetrics({ stats }) {
    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total Drawings</span>
                    <span className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                        <FileText className="w-4 h-4" />
                    </span>
                </div>
                <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                    {stats.total || 0}
                </div>
                <span className="text-[11px] text-slate-400">In project repositories</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Approved for Site</span>
                    <span className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                    </span>
                </div>
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                    {stats.approved || 0}
                </div>
                <span className="text-[11px] text-slate-400">Ready for execution</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Under Review</span>
                    <span className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                        <Clock className="w-4 h-4" />
                    </span>
                </div>
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
                    {stats.under_review || 0}
                </div>
                <span className="text-[11px] text-slate-400">Awaiting consultant sign-off</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Superseded</span>
                    <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                        <Archive className="w-4 h-4" />
                    </span>
                </div>
                <div className="text-2xl font-black text-slate-600 dark:text-slate-300 mt-1">
                    {stats.superseded || 0}
                </div>
                <span className="text-[11px] text-slate-400">Archived older revisions</span>
            </div>
        </div>
    );
}
