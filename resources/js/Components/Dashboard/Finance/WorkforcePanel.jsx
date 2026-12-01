import { Plus } from 'lucide-react';
import { Link } from '@inertiajs/react';
import CalendarDate from '@/Components/CalendarDate';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import StatusBadge from '@/Components/ui/StatusBadge';
import { money, number, shortMoney } from '@/lib/format';

export default function WorkforcePanel({
    permanentStaffMonthlyPayroll,
    recentMusterRolls = [],
    totalCasualLaborPaid,
    totalWorkforceBurn,
}) {
    return (
        <Card
            title="Workforce payroll & labor outflows"
            description="Permanent staff salaries & site casual daily wages."
            link={{ href: '/labor/muster-rolls', label: 'All daily wage sheets' }}
            className="flex flex-col justify-between"
        >
            <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Staff salaries</span>
                        <div className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                            {shortMoney(permanentStaffMonthlyPayroll)}
                        </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Casual wages</span>
                        <div className="text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                            {shortMoney(totalCasualLaborPaid)}
                        </div>
                    </div>
                    <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">Workforce burn</span>
                        <div className="text-base font-semibold text-rose-700 dark:text-rose-400 tabular-nums mt-0.5">
                            {shortMoney(totalWorkforceBurn)}
                        </div>
                    </div>
                </div>

                <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                        Recent labor wage sheets
                    </div>
                    {recentMusterRolls.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                            No labor wage sheets recorded yet.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {recentMusterRolls.map((mr) => (
                                <div
                                    key={mr.id}
                                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-slate-900 dark:text-white truncate">
                                                {mr.muster_roll_no}
                                            </span>
                                            <StatusBadge status={mr.status} />
                                        </div>
                                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                            <span>{mr.project?.name || 'Project'}</span>
                                            <span>·</span>
                                            <span>{number(mr.total_workers || 0)} workers</span>
                                            <span>·</span>
                                            {mr.date ? <CalendarDate date={mr.date} /> : <span>Today</span>}
                                        </div>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <div className="font-medium text-slate-900 dark:text-white tabular-nums">
                                            {money(mr.total_net_amount || 0)}
                                        </div>
                                        <Link
                                            href={`/labor/muster-rolls/${mr.id}`}
                                            className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                                        >
                                            Audit sheet &rarr;
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <Link
                    href="/hr/attendance/monthly-summary"
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                    Monthly staff payroll ledger &rarr;
                </Link>
                <Button href="/labor/muster-rolls/create" icon={Plus}>
                    Log wage sheet
                </Button>
            </div>
        </Card>
    );
}
