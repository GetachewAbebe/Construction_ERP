import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CalendarDate from '@/Components/CalendarDate';
import {
    ArrowLeft,
    Edit,
    Building2,
    Briefcase,
    Mail,
    Phone,
    Calendar,
    DollarSign,
    CheckCircle2,
    Clock,
    UserCheck,
    CalendarCheck,
    Shield,
    FileText,
} from 'lucide-react';

export default function Show({ employee, recentLeaves = [] }) {
    const fullName = `${employee.first_name || ''} ${employee.last_name || ''}`.trim() || 'Employee Profile';
    const departmentName = employee.department_rel?.name || employee.department || 'Site Operations';
    const positionTitle = employee.position_rel?.title || employee.position || 'Operations Staff';
    const initials = `${employee.first_name ? employee.first_name.charAt(0) : 'E'}${employee.last_name ? employee.last_name.charAt(0) : ''}`.toUpperCase();

    const isActive = (employee.status || 'Active').toLowerCase() === 'active';

    return (
        <AuthenticatedLayout title={`${fullName} — Workforce Profile`} header="Human Resources">
            <div className="max-w-6xl mx-auto space-y-6">
                {/* Header Navigation */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/hr/employees"
                            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
                            title="Back to Directory"
                        >
                            <ArrowLeft className="w-4 h-4" />
                        </Link>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                                    {fullName}
                                </h1>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    isActive
                                        ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
                                        : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
                                }`}>
                                    {employee.status || 'Active'}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Personnel Record &bull; Staff ID: #{employee.employee_id || employee.id}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href={`/hr/employees/${employee.id}/edit`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                        >
                            <Edit className="w-3.5 h-3.5" />
                            <span>Edit Record</span>
                        </Link>
                    </div>
                </div>

                {/* Profile Overview Card */}
                <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-4">
                            {employee.profile_picture_url ? (
                                <img
                                    src={employee.profile_picture_url}
                                    alt={fullName}
                                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-2 ring-blue-500/30 shadow-md shrink-0"
                                />
                            ) : (
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white font-black text-xl sm:text-2xl flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0">
                                    {initials}
                                </div>
                            )}
                            <div>
                                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                                    {fullName}
                                </h2>
                                <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                                    {positionTitle}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900/60">
                                        <Building2 className="w-3 h-3" />
                                        <span>{departmentName}</span>
                                    </span>
                                    {employee.employment_type && (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                            <Briefcase className="w-3 h-3" />
                                            <span>{employee.employment_type}</span>
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex sm:flex-col sm:items-end gap-3 text-xs text-slate-500">
                            <div>
                                <span className="text-[10px] uppercase font-bold text-slate-400 block sm:text-right">Hire Date</span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">
                                    <CalendarDate date={employee.hire_date} />
                                </span>
                            </div>
                            {Boolean(employee.salary) && (
                                <div>
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block sm:text-right">Monthly Base</span>
                                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                                        ETB {Number(employee.salary).toLocaleString()}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Detailed Attributes Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
                        <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                                <span className="text-[10px] uppercase font-bold tracking-wider">Corporate Email</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {employee.email || '—'}
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Phone className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                <span className="text-[10px] uppercase font-bold tracking-wider">Phone Number</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                                {employee.phone || '—'}
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Building2 className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                                <span className="text-[10px] uppercase font-bold tracking-wider">Department</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {departmentName}
                            </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                                <span className="text-[10px] uppercase font-bold tracking-wider">Linked User Account</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                                {employee.user ? (
                                    <span className="text-indigo-600 dark:text-indigo-400">
                                        {employee.user.email}
                                    </span>
                                ) : (
                                    <span className="text-slate-400">Not linked to login</span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sub-sections: Recent Attendance & Leave Filings */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {/* Recent Attendance Logs */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-blue-600" />
                                    <span>Recent Shift Attendance (Last 10)</span>
                                </h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    Site punch records and timekeeping.
                                </p>
                            </div>
                            <Link
                                href="/hr/attendance"
                                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
                            >
                                Roll Call &rarr;
                            </Link>
                        </div>

                        {!employee.attendances || employee.attendances.length === 0 ? (
                            <div className="py-8 text-center text-xs text-slate-400">
                                No recent clock-in records logged for this employee.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {employee.attendances.map((att) => {
                                    const clockIn = att.clock_in ? new Date(att.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
                                    const clockOut = att.clock_out ? new Date(att.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—';
                                    const statusLower = (att.status || 'present').toLowerCase();
                                    const isLate = statusLower === 'late';

                                    return (
                                        <div
                                            key={att.id}
                                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <div className={`w-2 h-2 rounded-full ${isLate ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                                                <div>
                                                    <div className="font-semibold text-slate-800 dark:text-slate-200">
                                                        <CalendarDate date={att.clock_in} />
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                                        {clockIn} &rarr; {clockOut}
                                                    </div>
                                                </div>
                                            </div>

                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                isLate
                                                    ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                                                    : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                            }`}>
                                                {att.status || 'Present'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Leave Requests & Time-Off History */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <CalendarCheck className="w-4 h-4 text-purple-600" />
                                    <span>Leave History</span>
                                </h3>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                    Approved and pending time-off filings.
                                </p>
                            </div>
                            <Link
                                href="/hr/leaves"
                                className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline"
                            >
                                All Leaves &rarr;
                            </Link>
                        </div>

                        {recentLeaves.length === 0 ? (
                            <div className="py-8 text-center text-xs text-slate-400">
                                No leave requests recorded for this employee.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {recentLeaves.map((lv) => {
                                    const status = (lv.status || 'Pending').toLowerCase();
                                    const isApproved = status === 'approved';
                                    const isPending = status === 'pending';

                                    return (
                                        <div
                                            key={lv.id}
                                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs"
                                        >
                                            <div>
                                                <div className="font-semibold text-slate-800 dark:text-slate-200">
                                                    <CalendarDate date={lv.start_date} /> &rarr; <CalendarDate date={lv.end_date} />
                                                </div>
                                                <div className="text-[11px] text-slate-500 italic mt-0.5">
                                                    "{lv.reason || 'Personal leave'}"
                                                </div>
                                            </div>

                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                isApproved
                                                    ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                                                    : isPending
                                                    ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                                                    : 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                                            }`}>
                                                {lv.status || 'Pending'}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

