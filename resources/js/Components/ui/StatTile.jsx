import { Link } from '@inertiajs/react';

const TREND_TONES = {
    good: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    bad: 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    warn: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    neutral: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

/** A small line of recent values, oldest first. Shape only: no axis, so it never stands alone. */
function Sparkline({ values }) {
    const nums = values.map(Number).filter((v) => Number.isFinite(v));
    if (nums.length < 2) return null;
    const max = Math.max(...nums);
    const min = Math.min(...nums);
    const points = nums.map((v, i) => `${((i / (nums.length - 1)) * 96).toFixed(1)},${(28 - ((v - min) / (max - min || 1)) * 24).toFixed(1)}`).join(' ');

    return (
        <svg width="96" height="32" viewBox="0 0 96 32" className="shrink-0 text-blue-700 dark:text-blue-400" aria-hidden>
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

/**
 * One headline figure. Optional `trend` ({ label, tone: good|bad|warn|neutral }) shows a chip
 * before the note; optional `spark` (numbers, oldest first) draws the recent shape.
 */
export default function StatTile({ label, value, note, href, negative = false, trend, spark }) {
    const body = (
        <>
            <div className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</div>
            <div className="mt-2 flex items-end justify-between gap-3">
                <div className={`text-[1.75rem] leading-none font-bold tracking-tight tabular-nums ${negative ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{value}</div>
                {spark && <Sparkline values={spark} />}
            </div>
            {(note || trend) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                    {trend && <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${TREND_TONES[trend.tone] ?? TREND_TONES.neutral}`}>{trend.label}</span>}
                    {note && <span>{note}</span>}
                </div>
            )}
        </>
    );
    const classes = 'block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4.5 shadow-card dark:shadow-none';

    return href
        ? <Link href={href} className={`${classes} hover:border-slate-300 dark:hover:border-slate-700 transition-colors`}>{body}</Link>
        : <div className={classes}>{body}</div>;
}
