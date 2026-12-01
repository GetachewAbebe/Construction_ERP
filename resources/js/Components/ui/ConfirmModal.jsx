import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import Button from '@/Components/ui/Button';

export default function ConfirmModal({
    open,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger',
    processing = false,
    onConfirm,
    onCancel,
}) {
    useEffect(() => {
        if (!open) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !processing) {
                onCancel();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, processing, onCancel]);

    if (!open) {
        return null;
    }

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        >
            <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
                            <AlertTriangle className="w-5 h-5" aria-hidden />
                        </div>
                        <h2 id="confirm-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
                            {title}
                        </h2>
                    </div>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={processing}
                        aria-label="Close dialog"
                        className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{message}</p>

                <div className="flex items-center justify-end gap-2 pt-2">
                    <Button variant="secondary" onClick={onCancel} disabled={processing}>
                        {cancelLabel}
                    </Button>
                    <Button variant={variant} onClick={onConfirm} disabled={processing}>
                        {processing ? 'Working…' : confirmLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
}

