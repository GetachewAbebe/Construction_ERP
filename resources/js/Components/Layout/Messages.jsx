import { AlertCircle, CheckCircle2 } from 'lucide-react';

function Message({ tone, children }) {
    const good = tone === 'good';
    const Icon = good ? CheckCircle2 : AlertCircle;

    return (
        <div role={good ? 'status' : 'alert'} className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${good
            ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
            : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'}`}
        >
            <Icon className="w-4.5 h-4.5 mt-px shrink-0" aria-hidden />
            <div>{children}</div>
        </div>
    );
}

/** Result of the last action. A rejected form always explains itself here. */
export default function Messages({ flash, errors }) {
    const problems = [...new Set(Object.values(errors ?? {}).flat())].slice(0, 5);
    if (!flash?.success && !flash?.error && problems.length === 0) return null;

    return (
        <div className="mb-5 space-y-2 print:hidden no-print">
            {flash?.success && <Message tone="good">{flash.success}</Message>}
            {flash?.error && <Message tone="bad">{flash.error}</Message>}
            {problems.length > 0 && (
                <Message tone="bad"><ul className="space-y-0.5">{problems.map((text) => <li key={text}>{text}</li>)}</ul></Message>
            )}
        </div>
    );
}
