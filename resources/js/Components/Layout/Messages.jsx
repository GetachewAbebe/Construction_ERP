import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

const TOAST_MS = 5000;

/** A finished action: a short toast in the corner that closes itself. */
function Toast({ text, onClose }) {
    useEffect(() => {
        const timer = setTimeout(onClose, TOAST_MS);
        return () => clearTimeout(timer);
    }, [text, onClose]);

    return (
        <div role="status" className="fixed bottom-6 right-6 z-[70] flex max-w-md items-start gap-3 rounded-xl bg-slate-900 px-4 py-3.5 text-sm text-white shadow-2xl print:hidden no-print dark:bg-slate-800 dark:ring-1 dark:ring-slate-700">
            <CheckCircle2 className="mt-px w-4.5 h-4.5 shrink-0 text-emerald-400" aria-hidden />
            <div className="flex-1">{text}</div>
            <button type="button" onClick={onClose} aria-label="Dismiss" className="-mr-1 rounded p-0.5 text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
        </div>
    );
}

/** A problem: stays on the page, above the content, until the next action. */
function Problem({ children }) {
    return (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="w-4.5 h-4.5 mt-px shrink-0" aria-hidden />
            <div>{children}</div>
        </div>
    );
}

/** Result of the last action. A rejected form always explains itself here. */
export default function Messages({ flash, errors }) {
    const problems = [...new Set(Object.values(errors ?? {}).flat())].slice(0, 5);
    const [toast, setToast] = useState(flash?.success ?? null);

    useEffect(() => {
        setToast(flash?.success ?? null);
    }, [flash]);

    return (
        <>
            {toast && <Toast text={toast} onClose={() => setToast(null)} />}
            {(flash?.error || problems.length > 0) && (
                <div className="mb-5 space-y-2 print:hidden no-print">
                    {flash?.error && <Problem>{flash.error}</Problem>}
                    {problems.length > 0 && (
                        <Problem><ul className="space-y-0.5">{problems.map((text) => <li key={text}>{text}</li>)}</ul></Problem>
                    )}
                </div>
            )}
        </>
    );
}
