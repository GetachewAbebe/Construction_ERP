import { useState, useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AttendanceSubNav from '@/Components/HR/AttendanceSubNav';
import CalendarDate from '@/Components/CalendarDate';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import {
    Calendar,
    DollarSign,
    Search,
    ChevronLeft,
    ChevronRight,
    Info,
    Building2,
    Users,
    TrendingUp,
    CheckCircle2,
    Clock,
    Briefcase,
} from 'lucide-react';

export default function WeeklySalary({
    weekStart,
    weekEnd,
    analysis = [],
}) {
    const [selectedDate, setSelectedDate] = useState(weekStart);
    const [search, setSearch] = useState('');

    const handleDateChange = (newDate) => {
        setSelectedDate(newDate);
        router.get('/hr/attendance/weekly-salary', { week_start: newDate }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const navigateWeek = (offsetDays) => {
        const d = new Date(selectedDate);
        d.setDate(d.getDate() + offsetDays);
        handleDateChange(d.toISOString().split('T')[0]);
    };

    const filteredAnalysis = analysis.filter(row => {
        const emp = row.employee || {};
        const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.toLowerCase();
        const dept = (emp.department || '').toLowerCase();
        const pos = (emp.position || '').toLowerCase();
        const q = search.toLowerCase();
        return fullName.includes(q) || dept.includes(q) || pos.includes(q);
    });

    const totalProjectedPayout = analysis.reduce((acc, curr) => acc + (Number(curr.payable_amount) || 0), 0);
    const totalCredits = analysis.reduce((acc, curr) => acc + (Number(curr.credits) || 0), 0);

    const deptWeeklySpend = useMemo(() => {
        const map = {};
        analysis.forEach(row => {
            const dept = row.employee?.department || 'General Operations';
            map[dept] = (map[dept] || 0) + (Number(row.payable_amount) || 0);
        });
        return Object.entries(map).map(([category, total]) => ({
            category,
            total: Math.round(total),
        })).sort((a, b) => b.total - a.total);
    }, [analysis]);

    const daysWorkedDistribution = useMemo(() => {
        let full = 0;
        let partial = 0;
        let low = 0;
        let none = 0;

        analysis.forEach(row => {
            const c = Number(row.credits) || 0;
            if (c >= 5) full++;
            else if (c >= 3) partial++;
            else if (c >= 1) low++;
            else none++;
        });

        return [
            { category: 'Full Shift (5–6 Days)', total: full },
            { category: 'Partial Shift (3–4.5 Days)', total: partial },
            { category: 'Light Shift (1–2.5 Days)', total: low },
            { category: 'Zero / Leave (0 Days)', total: none },
        ].filter(item => item.total > 0);
    }, [analysis]);

    const formatETB = (val) => {
        return Number(val || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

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
        <AuthenticatedLayout title="Weekly Wage Projections" header={isFinance ? "Finance & Payroll Operations" : "Human Resources"}>
            <Head title={`Weekly Salary Analysis (${weekStart} to ${weekEnd})`} />

            <div className="space-y-6">
                {/* 1. Header with Breadcrumbs */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                            <Building2 className="w-3.5 h-3.5" />
                            <span>{isFinance ? 'Finance & Payroll Operations' : 'Staff Compensation & HR'}</span>
                            <span>•</span>
                            <span className="text-slate-400">Weekly Wage Projections</span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                            Weekly Salary &amp; Wage Projections
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Weekly earnings calculated from verified HR attendance records based on a 22-working-day monthly rate.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <div className="px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 text-blue-700 dark:text-blue-300 font-bold text-xs flex items-center gap-1.5 font-mono">
                            <Clock className="w-3.5 h-3.5" />
                            <span>22 Working Days Base</span>
                        </div>
                    </div>
                </div>

                {/* 2. Global Universal Tab Navigation */}
                <AttendanceSubNav active="weekly-salary" />

                {/* 3. KPI Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Card 1: Active Associates */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Associates Evaluated
                                </span>
                                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">
                                    {analysis.length}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Active roster payroll</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">Verified</span>
                        </div>
                    </div>

                    {/* Card 2: Total Recorded Days */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Days Worked
                                </span>
                                <div className="text-2xl font-black text-blue-600 dark:text-blue-400 font-mono mt-1">
                                    {totalCredits.toFixed(1)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Verified days worked</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">Days</span>
                        </div>
                    </div>

                    {/* Card 3: Projected Weekly Payout */}
                    <div className="rounded-2xl sm:rounded-3xl border border-teal-200/80 dark:border-teal-900/60 bg-gradient-to-br from-teal-50/40 via-white to-teal-50/10 dark:from-teal-950/20 dark:via-slate-900 dark:to-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-teal-500/50 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                                    Projected Weekly Payout
                                </span>
                                <div className="text-2xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                                    {formatETB(totalProjectedPayout)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-teal-600 text-white shadow-xs shrink-0">
                                <DollarSign className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-teal-100 dark:border-teal-900/50 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Gross week compensation</span>
                            <span className="font-extrabold text-teal-600 dark:text-teal-400 font-mono">ETB</span>
                        </div>
                    </div>
                </div>

                {/* 3b. Visual Analytics: Department Allocation & Shift Attendance */}
                {analysis.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                        <div className="lg:col-span-6 flex flex-col">
                            <DonutBreakdownChart
                                title="Weekly Department Wage Allocation"
                                subtitle="Distribution of weekly earnings across departments"
                                data={deptWeeklySpend}
                                valueKey="total"
                                labelKey="category"
                                centerLabel="Total ETB"
                                currency="ETB"
                            />
                        </div>
                        <div className="lg:col-span-6 flex flex-col">
                            <DonutBreakdownChart
                                title="Shift Attendance Performance"
                                subtitle="Employee days worked volume during this week"
                                data={daysWorkedDistribution}
                                valueKey="total"
                                labelKey="category"
                                centerLabel="Personnel"
                                currency=""
                            />
                        </div>
                    </div>
                )}

                {/* 4. Timeline Controls & Search Bar */}
                <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2 w-full md:w-auto">
                        <button
                            type="button"
                            onClick={() => navigateWeek(-7)}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                            title="Previous week"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>

                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
                            <span className="font-bold text-slate-500 dark:text-slate-400">Span:</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white flex items-center gap-1">
                                <CalendarDate date={weekStart} /> &rarr; <CalendarDate date={weekEnd} />
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => navigateWeek(7)}
                            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                            title="Next week"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Filter employee or position..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                    </div>
                </div>

                {/* 5. Salary Projections Table */}
                <div className="rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                                    <th className="py-3 px-4">Associate</th>
                                    <th className="py-3 px-4 text-center">Days Worked</th>
                                    <th className="py-3 px-4 text-center">Daily Wage Rate</th>
                                    <th className="py-3 px-4 text-center">Projected Gross Pay</th>
                                    <th className="py-3 px-4 text-right">Fulfillment Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                                {filteredAnalysis.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                                            No employee pay records match your query for this week.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAnalysis.map((row, idx) => {
                                        const emp = row.employee || {};
                                        const credits = Number(row.credits || 0);
                                        const dailyRate = Number(row.daily_rate || 0);
                                        const payable = Number(row.payable_amount || 0);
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
                                                                {emp.position || 'Staff'} • {emp.department || 'General'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    <div className="text-base font-black text-blue-600 dark:text-blue-400 font-mono">
                                                        {credits.toFixed(1)}
                                                    </div>
                                                    <div className="text-[9px] uppercase font-bold text-slate-400">days</div>
                                                </td>

                                                <td className="py-3.5 px-4 text-center font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                                                    {formatETB(dailyRate)} ETB
                                                </td>

                                                <td className="py-3.5 px-4 text-center">
                                                    <span className="inline-flex items-center px-3 py-1 rounded-xl text-xs font-bold font-mono bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-900">
                                                        {formatETB(payable)} ETB
                                                    </span>
                                                </td>

                                                <td className="py-3.5 px-4 text-right">
                                                    {credits >= 5 ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
                                                            Full Week (100%)
                                                        </span>
                                                    ) : credits > 0 ? (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900">
                                                            Partial ({credits.toFixed(1)})
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                                                            Inactive (0.0)
                                                        </span>
                                                    )}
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
