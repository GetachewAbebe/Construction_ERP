const TONES = {
    info: 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    good: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    waiting: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    bad: 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const TONE_OF = {
    approved: 'good', completed: 'good', certified: 'good', active: 'good', operational: 'good',
    paid: 'info', received: 'info', issued: 'info',
    pending: 'waiting', pending_approval: 'waiting', submitted: 'waiting', partially_paid: 'waiting', partially_received: 'waiting',
    rejected: 'bad', overdue: 'bad', cancelled: 'bad', breakdown: 'bad',
};

export default function StatusBadge({ status, label }) {
    const key = String(status ?? '').toLowerCase();
    const text = label ?? key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());

    return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[TONE_OF[key] ?? 'neutral']}`}>{text}</span>;
}
