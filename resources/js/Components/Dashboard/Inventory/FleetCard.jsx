import { Link } from '@inertiajs/react';
import Card from '@/Components/ui/Card';
import { number, percent } from '@/lib/format';

const STATES = [
    ['operational', 'Working', 'bg-emerald-500', '/inventory/equipment?status=operational'],
    ['standby', 'Standby', 'bg-slate-400 dark:bg-slate-500', '/inventory/equipment?status=standby'],
    ['maintenance', 'In maintenance', 'bg-amber-500', '/equipment/maintenance'],
    ['breakdown', 'Broken down', 'bg-rose-600', '/inventory/equipment?status=breakdown'],
];

/** Machines by state, and how many are due for service. */
export default function FleetCard({ fleet }) {
    const available = percent(fleet.operational + fleet.standby, fleet.total);

    return (
        <Card title="Fleet" description={fleet.total > 0 ? `${available}% of ${number(fleet.total)} machines available` : undefined} link={{ href: '/inventory/equipment', label: 'Fleet register' }}>
            {fleet.total === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">No machines registered.</p>
            ) : (
                <>
                    <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="img" aria-label="Machines by state">
                        {STATES.map(([key, , colour]) => fleet[key] > 0 && (
                            <div key={key} className={colour} style={{ width: `${(fleet[key] / fleet.total) * 100}%` }} />
                        ))}
                    </div>
                    <ul className="mt-3 space-y-1 text-sm">
                        {STATES.map(([key, label, colour, href]) => (
                            <li key={key}>
                                <Link href={href} className="flex items-center gap-2 hover:text-blue-700 dark:hover:text-blue-400">
                                    <span className={`h-2.5 w-2.5 rounded-sm ${colour}`} aria-hidden />
                                    <span className="flex-1 text-slate-600 dark:text-slate-300">{label}</span>
                                    <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{number(fleet[key])}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {fleet.serviceDue > 0 && (
                        <Link href="/inventory/equipment?status=service_due" className="mt-3 block rounded-lg bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-sm text-amber-900 dark:text-amber-200 hover:underline">
                            {number(fleet.serviceDue)} {fleet.serviceDue === 1 ? 'machine is' : 'machines are'} due for service
                        </Link>
                    )}
                </>
            )}
        </Card>
    );
}
