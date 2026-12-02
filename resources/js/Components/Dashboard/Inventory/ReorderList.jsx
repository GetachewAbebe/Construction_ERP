import { Link } from '@inertiajs/react';
import EmptyState from '@/Components/ui/EmptyState';
import StatusBadge from '@/Components/ui/StatusBadge';
import { number } from '@/lib/format';

/** Items at or below their reorder point. */
export default function ReorderList({ items }) {
    if (items.length === 0) {
        return <EmptyState>Every item is above its reorder level.</EmptyState>;
    }

    return (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {items.map((item) => (
                <li key={item.id}>
                    <Link href={`/inventory/items/${item.id}/edit`} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-900 dark:text-white">{item.name}</span>
                            <span className="block truncate text-slate-500 dark:text-slate-400">{[item.itemNo, item.warehouse].filter(Boolean).join(' · ')}</span>
                        </span>
                        <span className="text-right tabular-nums">
                            <span className="block font-semibold text-slate-900 dark:text-white">{number(item.quantity)} {item.unit}</span>
                            <span className="block text-xs text-slate-500 dark:text-slate-400">reorder at {number(item.reorderPoint)}</span>
                        </span>
                        {item.quantity <= 0 && <StatusBadge status="overdue" label="Out" />}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
