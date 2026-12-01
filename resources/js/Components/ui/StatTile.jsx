import { Link } from '@inertiajs/react';

/** One headline figure. */
export default function StatTile({ label, value, note, href, negative = false }) {
    const body = (
        <>
            <div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
            <div className={`mt-1 text-2xl font-semibold ${negative ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{value}</div>
            {note && <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{note}</div>}
        </>
    );
    const classes = 'block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4';

    return href
        ? <Link href={href} className={`${classes} hover:border-slate-400 dark:hover:border-slate-600 transition-colors`}>{body}</Link>
        : <div className={classes}>{body}</div>;
}
