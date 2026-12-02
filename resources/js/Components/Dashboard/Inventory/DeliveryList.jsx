import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import EmptyState from '@/Components/ui/EmptyState';
import StatusBadge from '@/Components/ui/StatusBadge';
import { shortMoney } from '@/lib/format';

/** Purchase orders still to be delivered, the most urgent first. */
export default function DeliveryList({ orders }) {
    if (orders.length === 0) {
        return <EmptyState>No purchase orders are waiting for delivery.</EmptyState>;
    }

    return (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {orders.map((order) => (
                <li key={order.id}>
                    <Link href={`/inventory/purchase-orders/${order.id}`} className="flex items-center gap-3 px-5 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-900 dark:text-white">{order.number} · {order.vendor ?? 'No supplier'}</span>
                            <span className="block truncate text-slate-500 dark:text-slate-400">{order.project ?? 'Stock'} · {shortMoney(order.total)}</span>
                        </span>
                        <span className="shrink-0 text-right">
                            {order.due
                                ? <span className={`block tabular-nums ${order.overdue ? 'font-semibold text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}><CalendarDate date={order.due} /></span>
                                : <span className="block text-slate-500 dark:text-slate-400">No due date</span>}
                            {order.overdue ? <StatusBadge status="overdue" label="Late" /> : <StatusBadge status={order.status} label={order.statusLabel} />}
                        </span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
