import EmptyState from '@/Components/ui/EmptyState';
import { timeAgo } from '@/lib/format';

export default function ActivityList({ activity }) {
    if (activity.length === 0) {
        return <EmptyState>No activity yet.</EmptyState>;
    }

    return (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {activity.map((entry) => (
                <li key={entry.id} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-sm">
                    <span className="min-w-0 text-slate-700 dark:text-slate-200">
                        <span className="font-medium text-slate-900 dark:text-white">{entry.user}</span> {entry.action} {entry.subject}
                    </span>
                    <time dateTime={entry.at} className="shrink-0 text-slate-500 dark:text-slate-400">{timeAgo(entry.at)}</time>
                </li>
            ))}
        </ul>
    );
}
