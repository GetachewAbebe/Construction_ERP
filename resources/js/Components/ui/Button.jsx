import { Link } from '@inertiajs/react';

const VARIANTS = {
    primary: 'bg-blue-700 text-white hover:bg-blue-800 border-transparent',
    secondary: 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800',
    danger: 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40',
};

/** A button, or a link that looks like one when `href` is given. */
export default function Button({ href, variant = 'primary', icon: Icon, children, className = '', ...props }) {
    const classes = `inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-50 ${VARIANTS[variant]} ${className}`;
    const content = <>{Icon && <Icon className="w-4 h-4" aria-hidden />}{children}</>;

    return href
        ? <Link href={href} className={classes} {...props}>{content}</Link>
        : <button type="button" className={classes} {...props}>{content}</button>;
}
