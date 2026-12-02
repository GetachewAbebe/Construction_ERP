import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { CalendarCheck, UserPlus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CashFlowChart from '@/Components/Charts/CashFlowChart';
import CalendarDate from '@/Components/CalendarDate';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import EmptyState from '@/Components/ui/EmptyState';
import PageHeader from '@/Components/ui/PageHeader';
import StatTile from '@/Components/ui/StatTile';
import { number } from '@/lib/format';

function initials(name) {
    return String(name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function Avatar({ name }) {
    return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{initials(name)}</span>;
}

/** Pending leave, decided here: approve in one click; declining needs a reason, so it opens the review page. */
function LeaveRequests({ leaves }) {
    const [busy, setBusy] = useState(null);

    if (leaves.length === 0) {
        return <EmptyState>No leave requests are waiting.</EmptyState>;
    }

    const approve = (leave) => {
        setBusy(leave.id);
        router.post(`/admin/requests/leave/${leave.id}/approve`, {}, { preserveScroll: true, onFinish: () => setBusy(null) });
    };

    return (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
            {leaves.map((leave) => (
                <li key={leave.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <Avatar name={leave.name} />
                    <div className="min-w-40 flex-1 text-sm">
                        <div className="font-semibold text-slate-900 dark:text-white">
                            {leave.name}{leave.days ? <span className="font-normal text-slate-500 dark:text-slate-400"> · {leave.days} {leave.days === 1 ? 'day' : 'days'}</span> : null}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                            <CalendarDate date={leave.start} />{leave.end && leave.end !== leave.start ? <> – <CalendarDate date={leave.end} /></> : null}
                            {leave.department ? ` · ${leave.department}` : ''}
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Link href="/admin/requests/leave-approvals" className="inline-flex h-8 items-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">Review</Link>
                        {leave.canApprove && (
                            <button type="button" onClick={() => approve(leave)} disabled={busy === leave.id} className="inline-flex h-8 items-center rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50">
                                {busy === leave.id ? 'Approving…' : 'Approve'}
                            </button>
                        )}
                    </div>
                </li>
            ))}
        </ul>
    );
}

export default function HrDashboard({ today, week, pendingLeaveCount, pendingLeaves, departments, newStaff }) {
    const largest = Math.max(1, ...departments.map((d) => d.count));
    const recorded = week.some((day) => day.onTime + day.late > 0);

    return (
        <AuthenticatedLayout title="People">
            <div className="space-y-6">
                <PageHeader
                    title="People"
                    description="Attendance, leave and employees, today."
                    actions={(
                        <>
                            <Button href="/hr/attendance/daily-sheet" variant="secondary" icon={CalendarCheck}>Attendance sheet</Button>
                            <Button href="/hr/employees/create" icon={UserPlus}>Add employee</Button>
                        </>
                    )}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile
                        label="Attendance today"
                        value={`${number(today.present)} of ${number(today.active)}`}
                        trend={{ label: `${today.attendanceRate}%`, tone: today.attendanceRate >= 90 ? 'good' : 'warn' }}
                        note="of active staff checked in"
                        spark={week.map((day) => day.onTime + day.late)}
                        href="/hr/attendance"
                    />
                    <StatTile label="On time" value={number(today.onTime)} trend={{ label: `${today.punctualityRate}% punctual`, tone: 'good' }} href="/hr/attendance/daily-sheet" />
                    <StatTile label="Late" value={number(today.late)} note="after the shift start" href="/hr/attendance/daily-sheet" />
                    <StatTile label="On leave" value={number(today.onLeave)} note={`${number(pendingLeaveCount)} ${pendingLeaveCount === 1 ? 'request' : 'requests'} waiting`} href="/hr/leaves" />
                </div>

                <div className="grid gap-6 xl:grid-cols-5">
                    <Card title="Last seven days" description="Staff checked in on time and late" link={{ href: '/hr/attendance/weekly-sheet', label: 'Weekly sheet' }} className="xl:col-span-3">
                        {recorded
                            ? <CashFlowChart data={week} labels={{ onTime: 'On time', late: 'Late' }} format={number} unit="" />
                            : <EmptyState>No attendance recorded in the last seven days.</EmptyState>}
                    </Card>
                    <Card title="Leave requests" description={pendingLeaveCount > 0 ? `${number(pendingLeaveCount)} waiting for a decision` : undefined} link={{ href: '/hr/leaves', label: 'All leave' }} className="xl:col-span-2" flush>
                        <LeaveRequests leaves={pendingLeaves} />
                    </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card title="Departments" description={`${number(today.active)} active staff`} link={{ href: '/hr/employees', label: 'Employees' }}>
                        {departments.length === 0 ? <EmptyState>No departments yet.</EmptyState> : (
                            <ul className="space-y-2.5">
                                {departments.map((department) => (
                                    <li key={department.name} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
                                        <span className="truncate text-slate-600 dark:text-slate-300">{department.name}</span>
                                        <span className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800">
                                            <span className="block h-2.5 rounded-full bg-blue-700 dark:bg-blue-400" style={{ width: `${(department.count / largest) * 100}%` }} />
                                        </span>
                                        <span className="text-right font-semibold tabular-nums text-slate-900 dark:text-white">{department.count}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                    <Card title="Newest staff" link={{ href: '/hr/employees', label: 'All employees' }} flush>
                        {newStaff.length === 0 ? <EmptyState>No employees yet.</EmptyState> : (
                            <ul className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                                {newStaff.map((employee) => (
                                    <li key={employee.id}>
                                        <Link href={`/hr/employees/${employee.id}`} className="flex items-center gap-3 px-5 py-3 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <Avatar name={employee.name} />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-semibold text-slate-900 dark:text-white">{employee.name}</span>
                                                <span className="block truncate text-slate-500 dark:text-slate-400">{[employee.position, employee.department].filter(Boolean).join(' · ') || 'No position set'}</span>
                                            </span>
                                            {employee.hired && <span className="text-slate-500 dark:text-slate-400"><CalendarDate date={employee.hired} /></span>}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
