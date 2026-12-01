import { useState } from 'react';
import { Link } from '@inertiajs/react';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PageHeader from '@/Components/ui/PageHeader';
import StatTile from '@/Components/ui/StatTile';
import StatusBadge from '@/Components/ui/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AttendanceTrendChart from '@/Components/Dashboard/AttendanceTrendChart';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import CalendarDate from '@/Components/CalendarDate';
import { number } from '@/lib/format';
import {
    Users,
    Calendar,
    UserPlus,
    CalendarCheck,
    FileSpreadsheet,
    Search,
    ChevronRight,
} from 'lucide-react';

export default function HrDashboard({
    employeeCount = 0,
    activeEmployees = 0,
    onLeaveTodayCount = 0,
    pendingLeaveApprovals = 0,
    latestEmployees = [],
    pendingLeaves = [],
    departmentStats = [],
    chartLabels = [],
    onTimeData = [],
    lateData = [],
    presentToday = 0,
    lateToday = 0,
    attendanceRate = 100,
    punctualityRate = 95,
}) {
    const [staffSearch, setStaffSearch] = useState('');

    const filteredEmployees = latestEmployees.filter((emp) =>
        `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase().includes(staffSearch.toLowerCase()) ||
        (emp.department_rel?.name || '').toLowerCase().includes(staffSearch.toLowerCase()) ||
        (emp.position_rel?.name || emp.position || '').toLowerCase().includes(staffSearch.toLowerCase())
    );

    const formattedDeptData = departmentStats.map((d) => ({
        category: d.name,
        total: Number(d.total || 0),
    }));

    const presentCount = presentToday > 0 ? presentToday : (activeEmployees > 0 ? activeEmployees : 0);

    return (
        <AuthenticatedLayout title="People" header="Human Resources Hub">
            <div className="space-y-6">
                <PageHeader
                    title="People"
                    description="Attendance, leave and employees."
                    actions={(
                        <>
                            <Button href="/hr/attendance/daily-sheet" variant="secondary" icon={CalendarCheck}>
                                Attendance sheet
                            </Button>
                            <Button href="/hr/employees/create" icon={UserPlus}>
                                Add employee
                            </Button>
                        </>
                    )}
                />

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatTile
                        label="Total workforce"
                        value={number(employeeCount)}
                        note={`${number(activeEmployees)} active on duty`}
                        href="/hr/employees"
                    />
                    <StatTile
                        label="Present today"
                        value={number(presentCount)}
                        note={`${attendanceRate}% rate · ${punctualityRate}% on time (${number(lateToday)} late)`}
                        href="/hr/attendance/daily-sheet"
                    />
                    <StatTile
                        label="On leave today"
                        value={number(onLeaveTodayCount)}
                        note="Excused absences"
                        href="/hr/attendance"
                    />
                    <StatTile
                        label="Pending time-off"
                        value={number(pendingLeaveApprovals)}
                        note={pendingLeaveApprovals > 0 ? 'Requires HR review' : 'No pending filings'}
                        href="/admin/requests/leave-approvals"
                        negative={pendingLeaveApprovals > 0}
                    />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-7 flex flex-col">
                        <AttendanceTrendChart
                            labels={chartLabels}
                            onTimeData={onTimeData}
                            lateData={lateData}
                        />
                    </div>

                    <div className="lg:col-span-5 flex flex-col">
                        <DonutBreakdownChart
                            title="Workforce by department"
                            subtitle="Staff headcount distribution"
                            data={formattedDeptData}
                            valueKey="total"
                            labelKey="category"
                            centerLabel="Total staff"
                            currency=""
                        />
                    </div>
                </div>

                {pendingLeaves.length > 0 && (
                    <Card
                        title={`Pending time-off filings (${number(pendingLeaveApprovals)})`}
                        description="Workforce leave applications queued for supervisor and HR authorization."
                        link={{ href: '/admin/requests/leave-approvals', label: 'Leave approvals hub' }}
                        flush
                    >
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {pendingLeaves.map((lv) => {
                                const startDate = lv.start_date ? new Date(lv.start_date) : null;
                                const endDate = lv.end_date ? new Date(lv.end_date) : null;
                                const days = startDate && endDate
                                    ? Math.max(1, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1)
                                    : 1;

                                return (
                                    <div
                                        key={lv.id}
                                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                    >
                                        <div className="min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-sm font-medium text-slate-900 dark:text-white">
                                                    {lv.employee?.first_name} {lv.employee?.last_name}
                                                </span>
                                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                                    {lv.employee?.department_rel?.name || 'Operations'}
                                                </span>
                                                <StatusBadge
                                                    status="pending"
                                                    label={`${days} ${days === 1 ? 'day' : 'days'}`}
                                                />
                                            </div>
                                            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                                                {lv.reason || 'Personal time off requested'}
                                            </p>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                                                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                <span>
                                                    <CalendarDate date={lv.start_date} /> &rarr; <CalendarDate date={lv.end_date} />
                                                </span>
                                            </div>
                                            <Button href="/admin/requests/leave-approvals" variant="secondary">
                                                Review
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                )}

                <Card
                    title="Recent recruits & personnel directory"
                    description="Onboarded engineers, site foremen, plant operators, and craftsmen."
                    link={{ href: '/hr/employees', label: 'Full directory' }}
                    flush
                >
                    <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800">
                        <div className="relative max-w-xs">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search staff..."
                                value={staffSearch}
                                onChange={(e) => setStaffSearch(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
                            />
                        </div>
                    </div>

                    {filteredEmployees.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                            No employee records found matching your query.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredEmployees.map((emp) => {
                                const initials = `${emp.first_name ? emp.first_name.charAt(0) : 'E'}${emp.last_name ? emp.last_name.charAt(0) : ''}`;

                                return (
                                    <Link
                                        key={emp.id}
                                        href={`/hr/employees/${emp.id}`}
                                        className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold flex items-center justify-center text-xs shrink-0">
                                                {initials}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                    {emp.first_name} {emp.last_name}
                                                </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                                    {emp.position_rel?.name || emp.position || 'Operations Staff'} · {emp.department_rel?.name || 'Site Operations'}
                                                </div>
                                            </div>
                                        </div>

                                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </Card>

                <Card
                    title="Workforce shift tools & timesheets"
                    description="Quick links to attendance sheets and staff records."
                >
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <Link
                            href="/hr/attendance"
                            className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left"
                        >
                            <CalendarCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 mb-2" />
                            <div className="text-sm font-medium text-slate-900 dark:text-white">
                                Daily attendance
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Site roll call &amp; punches
                            </div>
                        </Link>

                        <Link
                            href="/hr/attendance/weekly-sheet"
                            className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left"
                        >
                            <FileSpreadsheet className="w-4 h-4 text-blue-700 dark:text-blue-400 mb-2" />
                            <div className="text-sm font-medium text-slate-900 dark:text-white">
                                Weekly timesheets
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Field hours &amp; overtime
                            </div>
                        </Link>

                        <Link
                            href="/hr/attendance/monthly-summary"
                            className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left"
                        >
                            <Calendar className="w-4 h-4 text-blue-700 dark:text-blue-400 mb-2" />
                            <div className="text-sm font-medium text-slate-900 dark:text-white">
                                Monthly summary
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Payroll readiness
                            </div>
                        </Link>

                        <Link
                            href="/hr/employees"
                            className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors text-left"
                        >
                            <Users className="w-4 h-4 text-blue-700 dark:text-blue-400 mb-2" />
                            <div className="text-sm font-medium text-slate-900 dark:text-white">
                                Employee roster
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Directory &amp; contracts
                            </div>
                        </Link>
                    </div>
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
