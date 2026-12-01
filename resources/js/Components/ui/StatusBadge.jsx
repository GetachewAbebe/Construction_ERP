const TONES = {
    good: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    waiting: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    bad: 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const TONE_OF = {
    approved: 'good', paid: 'good', completed: 'good', certified: 'good', received: 'good', active: 'good', operational: 'good',
    pending: 'waiting', pending_approval: 'waiting', submitted: 'waiting', partially_paid: 'waiting', partially_received: 'waiting',
    rejected: 'bad', overdue: 'bad', cancelled: 'bad', breakdown: 'bad',
};

export default function StatusBadge({ status, label }) {
    const key = String(status ?? '').toLowerCase();
    const text = label ?? key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());

    return <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-semibold ${TONES[TONE_OF[key] ?? 'neutral']}`}>{text}</span>;
}
