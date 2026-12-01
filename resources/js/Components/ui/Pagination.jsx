import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function renderLabel(rawLabel) {
    const label = String(rawLabel ?? '');
    if (label.includes('Previous') || label.includes('&laquo;')) {
        return (
            <span className="inline-flex items-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden />
                <span>Previous</span>
            </span>
        );
    }
    if (label.includes('Next') || label.includes('&raquo;')) {
        return (
            <span className="inline-flex items-center gap-1">
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden />
            </span>
        );
    }

    return label;
}

/** Safe Inertia paginator footer without raw HTML injection. */
export default function Pagination({ meta, itemLabel = 'records' }) {
    const links = meta?.links ?? [];
    if (links.length <= 3) {
        return null;
    }

    return (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div>
                Showing {meta.from ?? 0} to {meta.to ?? 0} of {meta.total ?? 0} {itemLabel}
            </div>
            <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
                {links.map((link, idx) => {
                    const content = renderLabel(link.label);
                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-300 dark:text-slate-700 cursor-not-allowed"
                            >
                                {content}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            preserveScroll
                            aria-current={link.active ? 'page' : undefined}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                                link.active
                                    ? 'bg-blue-700 text-white'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                        >
                            {content}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}

