import { useState, useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AttendanceSubNav from '@/Components/HR/AttendanceSubNav';
import CalendarDate from '@/Components/CalendarDate';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import {
    Calendar,
    DollarSign,
    Filter,
    Users,
    TrendingUp,
    Search,
    RefreshCw,
    Building2,
    CheckCircle2,
    Briefcase,
    Clock,
    UserCheck,
    ArrowUpRight,
} from 'lucide-react';

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

export default function MonthlySummary({
    perEmployee = [],
    totalEmployeesInScope = 0,
    totalCreditsInScope = 0,
    year,
    month,
    departmentFilter = '',
    departments = [],
    startOfMonth,
    endOfMonth,
}) {
    const [selectedYear, setSelectedYear] = useState(year || new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(month || new Date().getMonth() + 1);
    const [selectedDept, setSelectedDept] = useState(departmentFilter || '');
    const [search, setSearch] = useState('');

    const totalPayable = perEmployee.reduce((acc, curr) => acc + (Number(curr.payable_amount) || 0), 0);
    const totalLateDays = perEmployee.reduce((acc, curr) => acc + (Number(curr.late_days) || 0), 0);

    const deptPayrollData = useMemo(() => {
        const map = {};
        perEmployee.forEach(row => {
            const dept = row.employee?.department || 'General Operations';
            map[dept] = (map[dept] || 0) + (Number(row.payable_amount) || 0);
        });
        return Object.entries(map).map(([category, total]) => ({
            category,
            total: Math.round(total),
        })).sort((a, b) => b.total - a.total);
    }, [perEmployee]);

    const attendanceYieldData = useMemo(() => {
        let perfect = 0;
        let good = 0;
        let moderate = 0;
        let low = 0;

        perEmployee.forEach(row => {
            const c = Number(row.total_credits) || 0;
            if (c >= 22) perfect++;
            else if (c >= 16) good++;
            else if (c >= 10) moderate++;
            else low++;
        });

        return [
            { category: 'Full Standard (≥22 Days Worked)', total: perfect },
            { category: 'High Attendance (16–21.5 Days)', total: good },
            { category: 'Moderate Attendance (10–15.5 Days)', total: moderate },
            { category: 'Low Attendance / Leave (<10 Days)', total: low },
        ].filter(item => item.total > 0);
    }, [perEmployee]);

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/hr/attendance/monthly-summary', {
            year: selectedYear,
            month: selectedMonth,
            department: selectedDept || undefined,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleReset = () => {
        const now = new Date();
        setSelectedYear(now.getFullYear());
        setSelectedMonth(now.getMonth() + 1);
        setSelectedDept('');
        router.get('/hr/attendance/monthly-summary', {}, { preserveState: false });
    };

    const exportCsvUrl = `/hr/attendance/monthly-summary/export?year=${selectedYear}&month=${selectedMonth}${
        selectedDept ? `&department=${encodeURIComponent(selectedDept)}` : ''
    }`;

    const filteredList = perEmployee.filter(row => {
        const emp = row.employee || {};
        const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase();
        const dept = (emp.department || '').toLowerCase();
        const q = search.toLowerCase();
        return fullName.includes(q) || dept.includes(q);
    });

    const monthLabel = MONTH_NAMES[selectedMonth - 1] || 'Month';

    const getInitials = (firstName = '', lastName = '') => {
        return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'ST';
    };

    const { auth } = usePage().props;
    const user = auth?.user;
    const directRole = (user?.role || '').toLowerCase();
    const rolesString = Array.isArray(user?.roles)
        ? user.roles.map(r => (typeof r === 'string' ? r : r?.name || '')).join(' ').toLowerCase()
        : (typeof user?.roles === 'string' ? user.roles.toLowerCase() : '');
    const roleString = directRole || rolesString;
    const isFinance = roleString.includes('financ') || roleString.includes('account');

    return (
        <AuthenticatedLayout title={`Staff Monthly Payroll • ${monthLabel} ${selectedYear}`} header={isFinance ? "Finance & Payroll Operations" : "Human Resources"}>
            <Head title={`Staff Monthly Payroll (${monthLabel} ${selectedYear})`} />

            <div className="space-y-6">
                {/* 1. Master Page Header with Breadcrumbs */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                            <Building2 className="w-3.5 h-3.5" />
                            <span>{isFinance ? 'Finance & Payroll Operations' : 'Staff Compensation & HR'}</span>
                            <span>•</span>
                            <span className="text-slate-400">Monthly Payroll Summary</span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                            Permanent Staff Monthly Payroll Summary
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Payroll calculations for <strong className="text-slate-700 dark:text-slate-200">{monthLabel} {selectedYear}</strong> based on approved attendance records and verified days worked {selectedDept ? `• ${selectedDept}` : '• All Departments'}.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <div className="px-3.5 py-1.5 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-900/60 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Payroll Status: Active</span>
                        </div>
                    </div>
                </div>

                {/* 2. Global Universal Tab Navigation */}
                <AttendanceSubNav active="monthly-summary" exportUrl={exportCsvUrl} />

                {/* 3. High-Impact KPI Overview Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Card 1: Total Workforce */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Eligible Staff
                                </span>
                                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">
                                    {totalEmployeesInScope}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Active permanent staff</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">100% Verified</span>
                        </div>
                    </div>

                    {/* Card 2: Approved Working Days */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Approved Working Days
                                </span>
                                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                                    {Number(totalCreditsInScope).toFixed(1)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Payable working days</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">Verified</span>
                        </div>
                    </div>

                    {/* Card 3: Total Projected Monthly Payroll */}
                    <div className="rounded-2xl sm:rounded-3xl border border-teal-200/80 dark:border-teal-900/60 bg-gradient-to-br from-teal-50/40 via-white to-teal-50/10 dark:from-teal-950/20 dark:via-slate-900 dark:to-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-teal-500/50 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                                    Projected Monthly Payroll
                                </span>
                                <div className="text-2xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                                    {Number(totalPayable).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-teal-600 text-white shadow-xs shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-teal-100 dark:border-teal-900/50 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Gross disbursement</span>
                            <span className="font-extrabold text-teal-600 dark:text-teal-400 font-mono">ETB</span>
                        </div>
                    </div>

                    {/* Card 4: Audit Cycle Period */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-purple-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Payroll Period
                                </span>
                                <div className="text-sm font-bold text-slate-900 dark:text-white font-mono mt-1 flex items-center gap-1">
                                    {startOfMonth ? <CalendarDate date={startOfMonth} /> : 'Start'} &rarr; {endOfMonth ? <CalendarDate date={endOfMonth} /> : 'End'}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                                <Calendar className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Late arrivals: <strong className="text-amber-600">{totalLateDays}</strong></span>
                            <span className="font-semibold text-purple-600 dark:text-purple-400">{monthLabel}</span>
                        </div>
                    </div>
                </div>

                {/* 3b. Visual Analytics: Department Payroll Spend & Workforce Attendance Health */}
                {perEmployee.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                        <div className="lg:col-span-6 flex flex-col">
                            <DonutBreakdownChart
                                title="Department Payroll Allocation"
                                subtitle="Gross monthly compensation distribution by department"
                                data={deptPayrollData}
                                valueKey="total"
                                labelKey="category"
                                centerLabel="Total ETB"
                                currency="ETB"
                            />
                        </div>
                        <div className="lg:col-span-6 flex flex-col">
                            <DonutBreakdownChart
                                title="Workforce Attendance Distribution"
                                subtitle="Distribution of monthly attendance and working day compliance"
                                data={attendanceYieldData}
                                valueKey="total"
                                labelKey="category"
                                centerLabel="Total Staff"
                                currency=""
                            />
                        </div>
                    </div>
                )}

                {/* 4. Filter Parameters and Controls Bar */}
                <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
                    <form onSubmit={handleFilter} className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                    Payroll Year
                                </label>
                                <select
                                    value={selectedYear}
                                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                                    className="w-full text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white py-2 px-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                >
                                    {[2024, 2025, 2026, 2027, 2028].map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                    Payroll Month
                                </label>
                                <select
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                                    className="w-full text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white py-2 px-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                >
                                    {MONTH_NAMES.map((m, idx) => (
                                        <option key={m} value={idx + 1}>{m}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                                    Department
                                </label>
                                <select
                                    value={selectedDept}
                                    onChange={(e) => setSelectedDept(e.target.value)}
                                    className="w-full text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white py-2 px-3 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                >
                                    <option value="">All Departments</option>
                                    {departments.map(dept => (
                                        <option key={dept} value={dept}>{dept}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                type="submit"
                                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                            >
                                <Filter className="w-3.5 h-3.5" />
                                <span>Apply Filters</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleReset}
                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Reset to Current Month"
                            >
                                <RefreshCw className="w-4 h-4" />
                            </button>
                        </div>
                    </form>
                </div>

                {/* 5. Master Staff Payroll Register Table */}
                <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                <span>Verified Staff Payroll Register</span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold border border-teal-200 dark:border-teal-900">
                                    {filteredList.length} Personnel
                                </span>
                            </h2>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                                Gross wage calculations derived from verified daily attendance records.
                            </p>
                        </div>

                        <div className="relative w-full sm:w-72">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search personnel or department..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                            />
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                                    <th className="py-3 px-4">Staff Member</th>
                                    <th className="py-3 px-4">Department / Position</th>
                                    <th className="py-3 px-4 text-center">Present Days</th>
                                    <th className="py-3 px-4 text-center">Late Days</th>
                                    <th className="py-3 px-4 text-center">Days Worked</th>
                                    <th className="py-3 px-4 text-right">Gross Monthly Pay (ETB)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                {filteredList.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                                            No attendance or payroll records found for {monthLabel} {selectedYear}.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredList.map((row, idx) => {
                                        const emp = row.employee || {};
                                        const initials = getInitials(emp.first_name, emp.last_name);

                                        return (
                                            <tr key={emp.id || idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-black text-xs flex items-center justify-center shrink-0 border border-teal-200 dark:border-teal-800">
                                                            {initials}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-slate-900 dark:text-white">
                                                                {emp.first_name} {emp.last_name}
                                                            </div>
                                                            <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                                                                Emp ID: #{emp.employee_id || emp.id}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                                        {emp.department || 'Operations'}
                                                    </span>
                                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                                        {emp.position || 'Staff'}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-mono font-semibold text-slate-700 dark:text-slate-300">
                                                    <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold">
                                                        {row.present_days ?? row.records ?? 0}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-center font-mono">
                                                    {Number(row.late_days || 0) > 0 ? (
                                                        <span className="inline-block px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 font-bold">
                                                            {row.late_days}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-400">0</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black font-mono bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                                                        {Number(row.total_credits || 0).toFixed(1)}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    <div className="font-mono font-black text-slate-900 dark:text-white text-sm">
                                                        {Number(row.payable_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </div>
                                                    <div className="text-[10px] text-teal-600 dark:text-teal-400 font-mono">
                                                        Gross (ETB)
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
