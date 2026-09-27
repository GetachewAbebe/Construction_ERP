import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CalendarDate from '@/Components/CalendarDate';
import AttendanceSubNav from '@/Components/HR/AttendanceSubNav';
import AttendanceTrendChart from '@/Components/Dashboard/AttendanceTrendChart';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import {
    Clock,
    UserCheck,
    UserX,
    AlertCircle,
    Calendar,
    Search,
    LogIn,
    LogOut,
    FileSpreadsheet,
    DollarSign,
    BarChart3,
    CheckCircle2,
    Download,
    Users,
    Sparkles,
    Filter,
} from 'lucide-react';

export default function Index({
    attendances,
    employees = [],
    todayStats = {},
    myOpenAttendance,
    chartLabels = [],
    onTimeData = [],
    lateData = [],
    attendanceDailyTotals = [],
    departmentStats = [],
    filters = {},
}) {
    const { auth } = usePage().props;
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [empFilter, setEmpFilter] = useState(filters.employee_filter || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [quickEmployeeId, setQuickEmployeeId] = useState('');

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/hr/attendance', {
            date_from: dateFrom,
            date_to: dateTo,
            employee_filter: empFilter,
            status: statusFilter,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleQuickCheckIn = (e) => {
        e.preventDefault();
        router.post('/hr/attendance/check-in', {
            employee_id: quickEmployeeId || undefined,
        });
    };

    const handleQuickCheckOut = (id) => {
        router.post(`/hr/attendance/check-out/${id}`);
    };

    const attendanceList = attendances?.data || [];

    const exportCsvUrl = `/hr/attendance/export?date_from=${encodeURIComponent(dateFrom)}&date_to=${encodeURIComponent(dateTo)}&employee_filter=${encodeURIComponent(empFilter)}&status=${encodeURIComponent(statusFilter)}`;

    return (
        <AuthenticatedLayout title="Attendance Roster" header="Human Resources">
            <div className="space-y-6">
                {/* Header & Sub-Navigation */}
                <div className="flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
                                <span>Staff Compensation & Attendance</span>
                                <span>•</span>
                                <span>Operational Ledger</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                    Time & Attendance Ledger
                                </h1>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                                    <Clock className="w-3.5 h-3.5" />
                                    <span>Real-Time Logs</span>
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                Centralized workforce attendance ledger, clock events, shift records, and day-yield audits.
                            </p>
                        </div>
                    </div>

                    {/* Universal Module Navigation */}
                    <AttendanceSubNav active="overview" exportUrl={exportCsvUrl} />
                </div>

                {/* Instant Session Terminal Widget */}
                <div className="bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-slate-900/10 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-slate-900/40 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 p-4 sm:p-5 backdrop-blur-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                            <div className="h-11 w-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                                <Clock className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                    Instant Attendance Terminal
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Trigger live check-in or clock-out timestamp events for today's active shift.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {myOpenAttendance ? (
                                <button
                                    onClick={() => handleQuickCheckOut(myOpenAttendance.id)}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>Clock Out (Self)</span>
                                </button>
                            ) : (
                                <form onSubmit={handleQuickCheckIn} className="flex flex-wrap items-center gap-2">
                                    <select
                                        value={quickEmployeeId}
                                        onChange={(e) => setQuickEmployeeId(e.target.value)}
                                        className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-xs"
                                    >
                                        <option value="">Clock In Self ({auth?.user?.name || 'Current User'})</option>
                                        {employees.map((e) => (
                                            <option key={e.id} value={e.id}>
                                                {e.first_name} {e.last_name}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="submit"
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                                    >
                                        <LogIn className="w-4 h-4" />
                                        <span>Check In</span>
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>

                {/* KPI Overview */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:border-blue-500/40 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Total Active Staff
                            </span>
                            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                                <Users className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
                            {todayStats.total_employees || employees.length || 0}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                            Registered staff workforce
                        </div>
                    </div>

                    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:border-emerald-500/40 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Present Today
                            </span>
                            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                                <UserCheck className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                            {todayStats.present || 0}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                            Verified on-duty staff
                        </div>
                    </div>

                    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:border-amber-500/40 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                Late Arrivals
                            </span>
                            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400">
                                <AlertCircle className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-amber-600 dark:text-amber-400 font-mono">
                            {todayStats.late || 0}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                            Logged after grace window
                        </div>
                    </div>

                    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:border-rose-500/40 transition">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                On Leave / Absent
                            </span>
                            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400">
                                <UserX className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-2 text-2xl font-extrabold text-rose-600 dark:text-rose-400 font-mono">
                            {todayStats.on_leave || todayStats.absent || 0}
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                            Pending absence or approved leave
                        </div>
                    </div>
                </div>

                {/* Visual Analytics: 7-Day Shift Trend + Department Distribution */}
                {chartLabels.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                        <div className="lg:col-span-7 flex flex-col">
                            <AttendanceTrendChart
                                title="7-Day Attendance & Punctuality Trend"
                                subtitle="Daily workforce check-in performance (On-Time vs Late arrivals)"
                                labels={chartLabels}
                                onTimeData={onTimeData}
                                lateData={lateData}
                                dailyTotals={attendanceDailyTotals}
                            />
                        </div>
                        <div className="lg:col-span-5 flex flex-col">
                            <DonutBreakdownChart
                                title="Workforce by Department"
                                subtitle="Active staff distribution across operations"
                                data={departmentStats}
                                valueKey="total"
                                labelKey="category"
                                centerLabel="Total Staff"
                                currency=""
                            />
                        </div>
                    </div>
                )}

                {/* Filter Form */}
                <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
                    <form onSubmit={handleFilter} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                                From Date
                            </label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                                To Date
                            </label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                                Personnel
                            </label>
                            <select
                                value={empFilter}
                                onChange={(e) => setEmpFilter(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">All Personnel</option>
                                {employees.map((e) => (
                                    <option key={e.id} value={e.id}>
                                        {e.first_name} {e.last_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                                Attendance Status
                            </label>
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">All Statuses</option>
                                <option value="present">Present</option>
                                <option value="late">Late</option>
                                <option value="absent">Absent</option>
                                <option value="leave">On Leave</option>
                            </select>
                        </div>
                        <div className="flex items-end">
                            <button
                                type="submit"
                                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                                <Filter className="w-3.5 h-3.5" />
                                <span>Apply Filters</span>
                            </button>
                        </div>
                    </form>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                                <tr>
                                    <th className="py-3.5 px-4">Employee</th>
                                    <th className="py-3.5 px-4">Date</th>
                                    <th className="py-3.5 px-4">Morning Shift</th>
                                    <th className="py-3.5 px-4">Afternoon Shift</th>
                                    <th className="py-3.5 px-4">Clock In / Out</th>
                                    <th className="py-3.5 px-4">Days Credited</th>
                                    <th className="py-3.5 px-4 text-right">Quick Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                {attendanceList.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                                            No attendance logs recorded for selected dates.
                                        </td>
                                    </tr>
                                ) : (
                                    attendanceList.map((att) => (
                                        <tr key={att.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-xs shrink-0">
                                                        {att.employee?.first_name ? att.employee.first_name[0] : 'E'}
                                                        {att.employee?.last_name ? att.employee.last_name[0] : ''}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-semibold text-slate-900 dark:text-white truncate">
                                                            {att.employee ? `${att.employee.first_name} ${att.employee.last_name}` : 'Unknown'}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                                                            {att.employee?.department || 'Operations'}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                                                <CalendarDate date={att.date} />
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                    att.morning_status === 'present'
                                                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                        : att.morning_status === 'late'
                                                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
                                                        : att.morning_status === 'leave'
                                                        ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400'
                                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                                }`}>
                                                    {att.morning_status || 'absent'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                                    att.afternoon_status === 'present'
                                                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                        : att.afternoon_status === 'leave'
                                                        ? 'bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-400'
                                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                                }`}>
                                                    {att.afternoon_status || 'absent'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                                                {att.clock_in ? new Date(att.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                                {' / '}
                                                {att.clock_out ? new Date(att.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                            </td>
                                            <td className="py-3 px-4 font-bold font-mono text-slate-900 dark:text-white">
                                                {att.total_credit != null ? Number(att.total_credit).toFixed(2) : '1.00'}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                {!att.clock_out && (
                                                    <button
                                                        onClick={() => handleQuickCheckOut(att.id)}
                                                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 dark:bg-slate-800 dark:hover:bg-rose-950/50 dark:text-slate-300 dark:hover:text-rose-300 font-bold text-[11px] transition-colors cursor-pointer"
                                                    >
                                                        Clock Out
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {attendances?.links && attendances.links.length > 3 && (
                        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                            <div>
                                Showing {attendances.from || 0} to {attendances.to || 0} of {attendances.total || 0} entries
                            </div>
                            <div className="flex items-center gap-1">
                                {attendances.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveScroll
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                            link.active
                                                ? 'bg-blue-900 text-white'
                                                : link.url
                                                ? 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                                : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
