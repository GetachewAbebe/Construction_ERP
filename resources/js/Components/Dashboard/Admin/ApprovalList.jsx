import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import EmptyState from '@/Components/ui/EmptyState';
import { money } from '@/lib/format';

/** Document types waiting for this user's decision. */
export default function ApprovalList({ approvals }) {
    if (approvals.length === 0) {
        return <EmptyState>Nothing is waiting for your approval.</EmptyState>;
    }

    return (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {approvals.map((item) => (
                <li key={item.label}>
                    <Link href={item.href} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <span className="w-8 text-right font-semibold tabular-nums text-slate-900 dark:text-white">{item.count}</span>
                        <span className="flex-1 text-slate-700 dark:text-slate-200">{item.label}</span>
                        {item.amount !== null && <span className="tabular-nums text-slate-500 dark:text-slate-400">ETB {money(item.amount)}</span>}
                        <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden />
                    </Link>
                </li>
            ))}
        </ul>
    );
}
