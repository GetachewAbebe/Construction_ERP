export const formatCurrency = (val) => {
    return 'ETB ' + Number(val || 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

export const formatShortCurrency = (num) => {
    const val = Number(num || 0);
    if (Math.abs(val) >= 1000000) {
        return `ETB ${(val / 1000000).toFixed(2)}M`;
    }
    if (Math.abs(val) >= 1000) {
        return `ETB ${(val / 1000).toFixed(0)}K`;
    }
    return `ETB ${val.toLocaleString()}`;
};

export const getIpcBadgeClass = (status) => {
    switch (status) {
        case 'paid':
            return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80';
        case 'partially_paid':
            return 'bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/80';
        case 'certified':
            return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80';
        case 'submitted':
            return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80';
        default:
            return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700';
    }
};

export const getMusterRollBadgeClass = (status) => {
    switch (status) {
        case 'paid':
            return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80';
        case 'approved':
            return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80';
        case 'submitted':
            return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80';
        default:
            return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700';
    }
};
