import { router } from '@inertiajs/react';
import { Activity, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

export const handleUpdateDocStatus = (docId, newStatus) => {
    router.patch(
        `/documents/${docId}/status`,
        { status: newStatus },
        { preserveScroll: true }
    );
};

export const handleDeleteDoc = (docId, title) => {
    if (confirm(`Are you sure you want to permanently remove "${title}"?`)) {
        router.delete(`/documents/${docId}`, { preserveScroll: true });
    }
};

export const getStatusBadge = (status, isOverdue) => {
    if (status === 'completed') {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900">
                <CheckCircle2 className="w-3 h-3" /> Completed
            </span>
        );
    }
    if (status === 'delayed' || isOverdue) {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
                <AlertTriangle className="w-3 h-3" /> Delayed
            </span>
        );
    }
    if (status === 'in_progress') {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900">
                <Activity className="w-3 h-3" /> In Progress
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <Clock className="w-3 h-3" /> Pending
        </span>
    );
};
