export const certStatusClass = (st) => ({
    pending: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
    rejected: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
}[st] || 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300');
