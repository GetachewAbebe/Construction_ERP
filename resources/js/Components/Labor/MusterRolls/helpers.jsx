import { CheckCircle2, Clock } from 'lucide-react';

export const formatCurrency = (val) => {
    return Number(val || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

export const formatShortCurrency = (val) => {
    const num = Number(val || 0);
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M ETB`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k ETB`;
    return `${num.toLocaleString()} ETB`;
};

export const getStatusBadge = (st) => {
    switch (st) {
        case 'paid':
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="w-3 h-3" /> Wages Disbursed
                </span>
            );
        case 'approved':
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                    <CheckCircle2 className="w-3 h-3" /> PM Approved
                </span>
            );
        case 'submitted':
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    <Clock className="w-3 h-3" /> Pending Approval
                </span>
            );
        case 'draft':
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    Draft
                </span>
            );
        default:
            return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800">{st}</span>;
    }
};
