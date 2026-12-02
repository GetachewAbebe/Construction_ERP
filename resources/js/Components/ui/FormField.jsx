const baseControl =
    'w-full min-h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-3 focus:ring-blue-700/15 disabled:opacity-60';

export function Input({ className = '', ...props }) {
    return <input className={`${baseControl} ${className}`} {...props} />;
}

export function Select({ className = '', children, ...props }) {
    return (
        <select className={`${baseControl} ${className}`} {...props}>
            {children}
        </select>
    );
}

export function Textarea({ className = '', ...props }) {
    return <textarea className={`${baseControl} ${className}`} {...props} />;
}

export default function FormField({ label, htmlFor, required = false, hint, error, children }) {
    return (
        <div className="space-y-1.5">
            {label && (
                <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                    {label}
                    {required && <span className="ml-0.5 text-rose-600">*</span>}
                </label>
            )}
            {children}
            {hint && !error && <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
            {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
        </div>
    );
}

