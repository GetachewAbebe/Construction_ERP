import { Link } from '@inertiajs/react';
import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { money } from '@/lib/format';

/** Late or broken things, most serious first. */
export default function AttentionList({ items }) {
    if (items.length === 0) {
        return (
            <p className="flex items-center justify-center gap-2 px-5 py-8 text-sm text-slate-600 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden /> Nothing is late or out of service.
            </p>
        );
    }

    return (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {items.map((item) => {
                const critical = item.severity === 'critical';
                const Icon = critical ? AlertCircle : AlertTriangle;
                return (
                    <li key={item.label}>
                        <Link href={item.href} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <Icon className={`w-4 h-4 shrink-0 ${critical ? 'text-rose-600' : 'text-amber-600'}`} aria-label={critical ? 'Critical' : 'Warning'} />
                            <span className="flex-1 text-slate-700 dark:text-slate-200">{item.label}</span>
                            {item.amount ? <span className="tabular-nums text-slate-500 dark:text-slate-400">ETB {money(item.amount)}</span> : null}
                            <span className="w-6 text-right font-semibold tabular-nums text-slate-900 dark:text-white">{item.count}</span>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
