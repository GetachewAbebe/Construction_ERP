import { Link } from '@inertiajs/react';

/** A titled panel. `flush` lets a list or table run to the edges. */
export default function Card({ title, description, link, flush = false, className = '', children }) {
    return (
        <section className={`min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card dark:shadow-none flex flex-col ${className}`}>
            {title && (
                <header className="flex items-start justify-between gap-4 px-5 pt-4.5 pb-3.5">
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-slate-900 dark:text-white">{title}</h2>
                        {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
                    </div>
                    {link && <Link href={link.href} className="shrink-0 text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline">{link.label}</Link>}
                </header>
            )}
            <div className={flush ? 'flex-1' : 'flex-1 px-5 pb-5'}>{children}</div>
        </section>
    );
}
