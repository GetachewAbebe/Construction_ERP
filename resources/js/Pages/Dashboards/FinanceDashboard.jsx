import { useState, useMemo } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CostTrendChart from '@/Components/Dashboard/CostTrendChart';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';
import CalendarDate from '@/Components/CalendarDate';
import {
    Briefcase,
    Banknote,
    CreditCard,
    Wallet,
    Plus,
    Building2,
    TrendingUp,
    TrendingDown,
    Clock,
    CheckCircle2,
    AlertTriangle,
    ArrowRight,
    ArrowUpRight,
    ArrowDownRight,
    FileText,
    FileSpreadsheet,
    Printer,
    Search,
    ShieldCheck,
    Users,
    Receipt,
    Layers,
    DollarSign,
    ChevronRight,
    HelpCircle,
    Filter,
    SlidersHorizontal,
    HardHat,
    BarChart3,
    PieChart,
    ExternalLink,
    Check,
    X,
    Info,
} from 'lucide-react';

export default function FinanceDashboard({
    totalProjects = 0,
    totalBudget = 0,
    totalExpenses = 0,
    remainingBudget = 0,
    usagePercentage = 0,
    avgWeeklyBurn = 0,
    pendingExpenseCount = 0,
    pendingExpenseAmount = 0,
    pendingExpenses = [],
    recentTransactions = [],
    expenseCategories = [],
    monthlyCashFlow = [],
    projectBreakdown = [],
    portfolioLabels = [],
    portfolioBudgets = [],
    portfolioExpenses = [],
    recentProjects = [],
    // Net Treasury Liquidity
    totalCashInflows = 0,
    totalCashOutflows = 0,
    netCashPosition = 0,
    netRetentionSurplus = 0,
    // Client Billing (IPC) Metrics
    totalCertifiedRevenue = 0,
    totalClientCollected = 0,
    outstandingReceivables = 0,
    totalRetentionHeld = 0,
    pendingIpcCount = 0,
    recentCertificates = [],
    // Subcontractor Commitments & Retentions
    totalSubcontractorGross = 0,
    totalSubcontractorPaid = 0,
    totalSubcontractorRetention = 0,
    pendingSubcontractorCount = 0,
    pendingSubcontractorAmount = 0,
    recentSubcontractorCertificates = [],
    // Workforce Payroll & Casual Labor Metrics
    permanentStaffMonthlyPayroll = 0,
    activeEmployeesCount = 0,
    totalCasualLaborPaid = 0,
    pendingMusterRollPayout = 0,
    pendingMusterRollCount = 0,
    totalWorkforceBurn = 0,
    recentMusterRolls = [],
}) {
    // Interactive State
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'billing' | 'labor' | 'subcontracts' | 'projects' | 'vouchers'
    const [projectSearch, setProjectSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'critical' | 'caution' | 'ontrack'
    const [selectedProjectId, setSelectedProjectId] = useState('all');
    const [showMusterExplainer, setShowMusterExplainer] = useState(false);
    const [sortBy, setSortBy] = useState('budget'); // 'budget' | 'spent' | 'revenue' | 'margin' | 'burn'
    const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'

    const formatCurrency = (val) => {
        return 'ETB ' + Number(val || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    };

    const formatShortCurrency = (num) => {
        const val = Number(num || 0);
        if (Math.abs(val) >= 1000000) {
            return `ETB ${(val / 1000000).toFixed(2)}M`;
        }
        if (Math.abs(val) >= 1000) {
            return `ETB ${(val / 1000).toFixed(0)}K`;
        }
        return `ETB ${val.toLocaleString()}`;
    };

    // Filter and Sort Project Breakdown
    const filteredProjects = useMemo(() => {
        return projectBreakdown
            .filter((p) => {
                const matchesSearch =
                    (p.name || '').toLowerCase().includes(projectSearch.toLowerCase()) ||
                    (p.location || '').toLowerCase().includes(projectSearch.toLowerCase());
                
                if (!matchesSearch) return false;

                if (selectedProjectId !== 'all' && String(p.id) !== String(selectedProjectId)) {
                    return false;
                }

                if (statusFilter === 'critical') return p.usage_pct > 90;
                if (statusFilter === 'caution') return p.usage_pct > 75 && p.usage_pct <= 90;
                if (statusFilter === 'ontrack') return p.usage_pct <= 75;

                return true;
            })
            .sort((a, b) => {
                let valA = 0;
                let valB = 0;
                if (sortBy === 'budget') { valA = a.budget; valB = b.budget; }
                else if (sortBy === 'spent') { valA = a.spent; valB = b.spent; }
                else if (sortBy === 'revenue') { valA = a.certified_revenue; valB = b.certified_revenue; }
                else if (sortBy === 'margin') { valA = a.gross_profit; valB = b.gross_profit; }
                else if (sortBy === 'burn') { valA = a.usage_pct; valB = b.usage_pct; }

                return sortOrder === 'desc' ? valB - valA : valA - valB;
            });
    }, [projectBreakdown, projectSearch, selectedProjectId, statusFilter, sortBy, sortOrder]);

    const handleSort = (field) => {
        if (sortBy === field) {
            setSortOrder(sortOrder === 'desc' ? 'asc' : 'desc');
        } else {
            setSortBy(field);
            setSortOrder('desc');
        }
    };

    const getIpcBadgeClass = (status) => {
        switch (status) {
            case 'paid':
                return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80';
            case 'partially_paid':
                return 'bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800/80';
            case 'certified':
                return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80';
            case 'submitted':
                return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80';
            default:
                return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700';
        }
    };

    const getMusterRollBadgeClass = (status) => {
        switch (status) {
            case 'paid':
                return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80';
            case 'approved':
                return 'bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/80';
            case 'submitted':
                return 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80';
            default:
                return 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700';
        }
    };

    const isSurplus = netCashPosition >= 0;

    return (
        <AuthenticatedLayout title="Finance Treasury & Executive Command" header="Financial Treasury">
            <Head title="Enterprise Financial Hub" />

            <div className="space-y-6">
                {/* 1. HERO EXECUTIVE HEADER & COMMAND CENTER */}
                <div className="rounded-3xl bg-gradient-to-r from-emerald-950 via-teal-950 to-slate-950 p-6 sm:p-8 text-white shadow-xl relative overflow-hidden border border-emerald-500/20">
                    <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
                    <div className="absolute left-1/3 bottom-0 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                        <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold tracking-wider uppercase border border-emerald-500/30 flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                    Natanem Engineering Treasury &amp; Executive Command
                                </span>
                                <span className="text-xs text-slate-300">
                                    FY {new Date().getFullYear()} Integrated Portfolios
                                </span>
                            </div>
                            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
                                <span>Enterprise Financial Control &amp; Cost Hub</span>
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
                                Unified financial governance: Project capital budgets, FIDIC client IPC billings, multi-element project costs, trade subcontracts, and site casual labor disbursements.
                            </p>
                        </div>

                        {/* Top Action Shortcuts */}
                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <Link
                                href="/finance/client-certificates/create"
                                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
                            >
                                <FileText className="w-4 h-4" />
                                <span>Submit Client IPC</span>
                            </Link>

                            <Link
                                href="/finance/expenses/create"
                                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                            >
                                <Plus className="w-4 h-4" />
                                <span>Record Expense</span>
                            </Link>

                            <Link
                                href="/labor/muster-rolls/create"
                                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md shadow-purple-600/20 transition-all cursor-pointer"
                            >
                                <FileSpreadsheet className="w-4 h-4 text-purple-200" />
                                <span>Daily Labor Wages</span>
                            </Link>

                            <Link
                                href="/admin/requests/finance"
                                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 backdrop-blur-sm transition-all cursor-pointer relative"
                            >
                                <Banknote className="w-4 h-4 text-emerald-300" />
                                <span>Approvals Desk</span>
                                {pendingExpenseCount > 0 && (
                                    <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black ml-0.5 animate-pulse">
                                        {pendingExpenseCount}
                                    </span>
                                )}
                            </Link>

                            <button
                                onClick={() => window.print()}
                                className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white font-bold text-xs border border-white/10 transition-all cursor-pointer"
                                title="Print Financial Executive Report"
                            >
                                <Printer className="w-4 h-4" />
                                <span className="hidden sm:inline">Print Briefing</span>
                            </button>
                        </div>
                    </div>

                    {/* NET TREASURY LIQUIDITY STRIP */}
                    <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Client Collections (Inflow)
                            </span>
                            <div className="text-lg sm:text-xl font-black font-mono text-emerald-400 mt-0.5">
                                {formatShortCurrency(totalCashInflows)}
                            </div>
                            <span className="text-[10px] text-slate-400">Total IPC receipts banked</span>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Total Disbursed (Outflow)
                            </span>
                            <div className="text-lg sm:text-xl font-black font-mono text-amber-400 mt-0.5">
                                {formatShortCurrency(totalCashOutflows)}
                            </div>
                            <span className="text-[10px] text-slate-400">Expenses + Labor + Subs</span>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                Net Cash Position
                            </span>
                            <div className={`text-lg sm:text-xl font-black font-mono mt-0.5 flex items-center gap-1 ${
                                isSurplus ? 'text-emerald-300' : 'text-rose-400'
                            }`}>
                                {isSurplus ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                                <span>{formatShortCurrency(netCashPosition)}</span>
                            </div>
                            <span className="text-[10px] text-slate-400">
                                {isSurplus ? 'Treasury Surplus Buffer' : 'Operational Cash Deficit'}
                            </span>
                        </div>

                        <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                FIDIC Retention Balance
                            </span>
                            <div className="text-lg sm:text-xl font-black font-mono text-indigo-300 mt-0.5">
                                {formatShortCurrency(totalRetentionHeld)}
                            </div>
                            <span className="text-[10px] text-slate-400">Due on Defects Liability</span>
                        </div>
                    </div>
                </div>

                {/* 2. MUSTER ROLL EXPLAINER ACCORDION / CALLOUT */}
                <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 bg-gradient-to-r from-indigo-50/70 via-purple-50/40 to-white dark:from-indigo-950/30 dark:via-purple-950/20 dark:to-slate-900 p-4 sm:p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                            <div className="p-2 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5">
                                <HardHat className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                                        Site Casual Labor Wage Disbursements
                                    </h3>
                                    <button
                                        onClick={() => setShowMusterExplainer(!showMusterExplainer)}
                                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
                                    >
                                        <Info className="w-3.5 h-3.5" />
                                        <span>{showMusterExplainer ? 'Hide Details' : 'How does this work?'}</span>
                                    </button>
                                </div>
                                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                                    Casual labor wage calculations and cash disbursements for day artisans, computed from field-verified daily labor attendance.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <Link
                                href="/labor/muster-rolls/create"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Create Wage Roll</span>
                            </Link>
                            <Link
                                href="/labor/muster-rolls"
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors"
                            >
                                <span>All Payout Logs</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>

                    {showMusterExplainer && (
                        <div className="mt-4 pt-4 border-t border-indigo-100 dark:border-indigo-900/60 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-indigo-100 dark:border-indigo-900/40">
                                <div className="font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 mb-1">
                                    <Clock className="w-4 h-4" />
                                    <span>1. Field Attendance Verification</span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                                    Site supervisors log daily attendance and overtime on site. Finance fetches the verified headcounts to calculate and disburse wages.
                                </p>
                            </div>

                            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-indigo-100 dark:border-indigo-900/40">
                                <div className="font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1.5 mb-1">
                                    <Receipt className="w-4 h-4" />
                                    <span>2. Automated Wage Formulas</span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                                    Auto-calculates (Daily Base Rate + Overtime @ 1.5× rate - Deductions) with instant digital signatures or worker verification.
                                </p>
                            </div>

                            <div className="p-3 rounded-xl bg-white dark:bg-slate-800/70 border border-indigo-100 dark:border-indigo-900/40">
                                <div className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 mb-1">
                                    <ShieldCheck className="w-4 h-4" />
                                    <span>3. Automatic Expense Voucher</span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                                    When paid, the ERP auto-generates an approved Project Expense Voucher under category "Labor", instantly updating your project cost matrix without double-entry!
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                {/* 3. INTERACTIVE SECTION TABS */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <button
                        onClick={() => setActiveTab('overview')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'overview'
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        <BarChart3 className="w-4 h-4" />
                        <span>Treasury Overview</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('billing')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'billing'
                                ? 'bg-indigo-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        <FileText className="w-4 h-4" />
                        <span>FIDIC Client Billing &amp; IPCs</span>
                        {outstandingReceivables > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-indigo-200 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 text-[10px] font-mono">
                                {formatShortCurrency(outstandingReceivables)}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('labor')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'labor'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Users className="w-4 h-4" />
                        <span>Workforce &amp; Daily Wages</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('subcontracts')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'subcontracts'
                                ? 'bg-teal-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Briefcase className="w-4 h-4" />
                        <span>Trade Subcontracts</span>
                        {pendingSubcontractorCount > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-teal-200 dark:bg-teal-900 text-teal-800 dark:text-teal-200 text-[10px] font-mono">
                                {pendingSubcontractorCount}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('projects')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'projects'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        <Building2 className="w-4 h-4" />
                        <span>Project Margin Ledger</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('vouchers')}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                            activeTab === 'vouchers'
                                ? 'bg-amber-600 text-white shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        <CreditCard className="w-4 h-4" />
                        <span>Voucher Audit Trail</span>
                    </button>
                </div>

                {/* 4. 6 CORE EXECUTIVE KPI TILES */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                    {/* 1. Total Capital Budget */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-blue-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Project Budgets
                                </span>
                                <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-1">
                                    {formatShortCurrency(totalBudget)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                                <Briefcase className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{totalProjects} Portfolios</span>
                            <span className="font-semibold text-blue-600 dark:text-blue-400">Contract Sum</span>
                        </div>
                    </div>

                    {/* 2. Disbursed Project Expenses */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-amber-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Total Disbursed
                                </span>
                                <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                                    {formatShortCurrency(totalExpenses)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                                <CreditCard className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Burn Ratio</span>
                            <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">{usagePercentage}% Spent</span>
                        </div>
                    </div>

                    {/* 3. Certified Client IPC Revenue */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-indigo-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Certified Revenue (IPC)
                                </span>
                                <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 font-mono mt-1">
                                    {formatShortCurrency(totalCertifiedRevenue)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                                <FileText className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{pendingIpcCount} IPC Claims</span>
                            <button onClick={() => setActiveTab('billing')} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                                View Claims
                            </button>
                        </div>
                    </div>

                    {/* 4. Client Cash Collected */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-emerald-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Cash Collected
                                </span>
                                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1">
                                    {formatShortCurrency(totalClientCollected)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                                <Wallet className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Uncollected Due</span>
                            <span className="font-bold text-rose-500 dark:text-rose-400 font-mono">
                                {formatShortCurrency(outstandingReceivables)}
                            </span>
                        </div>
                    </div>

                    {/* 5. Permanent Staff Monthly Payroll */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-teal-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Monthly Staff Salaries
                                </span>
                                <div className="text-xl font-black text-teal-600 dark:text-teal-400 font-mono mt-1">
                                    {formatShortCurrency(permanentStaffMonthlyPayroll)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 shrink-0">
                                <Users className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">{activeEmployeesCount} Staff</span>
                            <Link href="/hr/attendance/monthly-summary" className="font-semibold text-teal-600 dark:text-teal-400 hover:underline">
                                Payroll
                            </Link>
                        </div>
                    </div>

                    {/* 6. Casual Labor Site Payouts */}
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-purple-500/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                    Site Casual Labor Paid
                                </span>
                                <div className="text-xl font-black text-purple-600 dark:text-purple-400 font-mono mt-1">
                                    {formatShortCurrency(totalCasualLaborPaid)}
                                </div>
                            </div>
                            <div className="p-2.5 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 shrink-0">
                                <FileSpreadsheet className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Muster Awaiting</span>
                            <span className="font-bold text-purple-600 dark:text-purple-400 font-mono">
                                {formatShortCurrency(pendingMusterRollPayout)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* 5. OVERVIEW TAB CONTENT */}
                {(activeTab === 'overview' || activeTab === 'projects') && (
                    <>
                        {/* PORTFOLIO BUDGET CONSUMPTION GAUGE */}
                        <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                                <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 rounded-full bg-emerald-500" />
                                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                        Enterprise Budget Burn &amp; Capital Consumption Capacity
                                    </h3>
                                </div>
                                <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                                    {formatCurrency(totalExpenses)} expended of {formatCurrency(totalBudget)} ({usagePercentage}%)
                                </span>
                            </div>
                            <div className="h-3.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-amber-500 transition-all duration-700"
                                    style={{ width: `${Math.min(100, usagePercentage)}%` }}
                                />
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 font-mono">
                                <span>0% (Commencement)</span>
                                <span>50% (Milestone Midpoint)</span>
                                <span>75% (Target Completion)</span>
                                <span className="text-rose-500 font-bold">100% (Budget Ceiling)</span>
                            </div>
                        </div>

                        {/* VISUAL ANALYTICS ROW: CASH FLOW TRAJECTORY + CATEGORY BREAKDOWN */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                            {/* Trailing 6 Months Cash Flow Outflow */}
                            <div className="lg:col-span-7 flex flex-col">
                                <CostTrendChart
                                    data={monthlyCashFlow}
                                    title="Capital Outflows &amp; Disbursal Trajectory"
                                    currency="ETB"
                                />
                            </div>

                            {/* Expense Categories Distribution */}
                            <div className="lg:col-span-5 flex flex-col">
                                <DonutBreakdownChart
                                    title="Expenditure Breakdown by Cost Head"
                                    subtitle="Disbursements grouped by category"
                                    data={expenseCategories}
                                    valueKey="total"
                                    labelKey="category"
                                    centerLabel="Total Spend"
                                    currency="ETB"
                                />
                            </div>
                        </div>
                    </>
                )}

                {/* 6. DUAL PILLARS: FIDIC CLIENT BILLING (IPC) & WORKFORCE PAYROLL */}
                {(activeTab === 'overview' || activeTab === 'billing' || activeTab === 'labor') && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* PILLAR 1: CLIENT PROGRESS BILLING & RECEIVABLES */}
                        {(activeTab === 'overview' || activeTab === 'billing') && (
                            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                                        <div className="flex items-center gap-2.5">
                                            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
                                                <FileText className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                                    FIDIC Client Billing &amp; IPC Receivables
                                                </h3>
                                                <p className="text-[11px] text-slate-400">
                                                    Interim Payment Certificates, Advance Recovery &amp; Retention Buffer
                                                </p>
                                            </div>
                                        </div>
                                        <Link
                                            href="/finance/client-certificates"
                                            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 shrink-0"
                                        >
                                            <span>All IPCs</span>
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>

                                    {/* IPC STAT STRIP */}
                                    <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 mb-4">
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Certified</span>
                                            <div className="text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
                                                {formatShortCurrency(totalCertifiedRevenue)}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Collected</span>
                                            <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                                                {formatShortCurrency(totalClientCollected)}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Retention Held</span>
                                            <div className="text-sm font-black text-amber-600 dark:text-amber-400 font-mono mt-0.5">
                                                {formatShortCurrency(totalRetentionHeld)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* RECENT CERTIFICATES LIST */}
                                    <div className="space-y-2.5">
                                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                            Recent Progress Certificates
                                        </div>
                                        {recentCertificates.length === 0 ? (
                                            <div className="py-6 text-center text-xs text-slate-400">
                                                No client payment certificates registered yet.
                                            </div>
                                        ) : (
                                            recentCertificates.map((cert) => (
                                                <div
                                                    key={cert.id}
                                                    className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-3 text-xs"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-slate-900 dark:text-white truncate">
                                                                {cert.certificate_no}
                                                            </span>
                                                            <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold capitalize ${getIpcBadgeClass(cert.status)}`}>
                                                                {cert.status.replace('_', ' ')}
                                                            </span>
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                                            <span>{cert.project?.name || 'Project'}</span>
                                                            <span>·</span>
                                                            <span>Due:</span>
                                                            {cert.payment_due_date ? <CalendarDate date={cert.payment_due_date} /> : <span>N/A</span>}
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <div className="font-mono font-bold text-slate-900 dark:text-white">
                                                            {formatCurrency(cert.total_certified_amount || 0)}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 font-mono">
                                                            Due: {formatCurrency(cert.balance_due || 0)}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                                    <span className="text-xs text-slate-500">
                                        Outstanding Receivables: <strong className="text-slate-900 dark:text-white font-mono">{formatCurrency(outstandingReceivables)}</strong>
                                    </span>
                                    <Link
                                        href="/finance/client-certificates/create"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>New Claim</span>
                                    </Link>
                                </div>
                            </div>
                        )}

                        {/* PILLAR 2: WORKFORCE PAYROLL & CASUAL LABOR */}
                        {(activeTab === 'overview' || activeTab === 'labor') && (
                            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
                                        <div className="flex items-center gap-2.5">
                                            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
                                                <Users className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                                    Workforce Payroll &amp; Labor Outflows
                                                </h3>
                                                <p className="text-[11px] text-slate-400">
                                                    Permanent Staff Salaries &amp; Site Casual Daily Wages
                                                </p>
                                            </div>
                                        </div>
                                        <Link
                                            href="/labor/muster-rolls"
                                            className="text-xs font-bold text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1 shrink-0"
                                        >
                                            <span>All Daily Wage Sheets</span>
                                            <ChevronRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>

                                    {/* WORKFORCE STAT STRIP */}
                                    <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 mb-4">
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Staff Salaries</span>
                                            <div className="text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5">
                                                {formatShortCurrency(permanentStaffMonthlyPayroll)}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Casual Wages</span>
                                            <div className="text-sm font-black text-purple-600 dark:text-purple-400 font-mono mt-0.5">
                                                {formatShortCurrency(totalCasualLaborPaid)}
                                            </div>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Workforce Burn</span>
                                            <div className="text-sm font-black text-rose-600 dark:text-rose-400 font-mono mt-0.5">
                                                {formatShortCurrency(totalWorkforceBurn)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* RECENT MUSTER ROLLS LIST */}
                                    <div className="space-y-2.5">
                                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                                            Recent Labor Wage Sheets
                                        </div>
                                        {recentMusterRolls.length === 0 ? (
                                            <div className="py-6 text-center text-xs text-slate-400">
                                                No labor wage sheets recorded yet.
                                            </div>
                                        ) : (
                                            recentMusterRolls.map((mr) => (
                                                <div
                                                    key={mr.id}
                                                    className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-3 text-xs"
                                                >
                                                    <div className="min-w-0">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-slate-900 dark:text-white truncate">
                                                                {mr.muster_roll_no}
                                                            </span>
                                                            <span className={`px-2 py-0.2 rounded-full text-[10px] font-bold capitalize ${getMusterRollBadgeClass(mr.status)}`}>
                                                                {mr.status}
                                                            </span>
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 truncate mt-0.5 flex items-center gap-1">
                                                            <span>{mr.project?.name || 'Project'}</span>
                                                            <span>·</span>
                                                            <span>{mr.total_workers || 0} Workers</span>
                                                            <span>·</span>
                                                            {mr.date ? <CalendarDate date={mr.date} /> : <span>Today</span>}
                                                        </div>
                                                    </div>
                                                    <div className="text-right shrink-0">
                                                        <div className="font-mono font-bold text-slate-900 dark:text-white">
                                                            {formatCurrency(mr.total_net_amount || 0)}
                                                        </div>
                                                        <Link
                                                            href={`/labor/muster-rolls/${mr.id}`}
                                                            className="text-[10px] font-semibold text-purple-600 dark:text-purple-400 hover:underline"
                                                        >
                                                            Audit Sheet &rarr;
                                                        </Link>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>

                                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                                    <Link
                                        href="/hr/attendance/monthly-summary"
                                        className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
                                    >
                                        <span>Monthly Staff Payroll Ledger</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                    <Link
                                        href="/labor/muster-rolls/create"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-colors"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Log Wage Sheet</span>
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* 7. SUBCONTRACTOR COMMITMENTS SECTION (When activeTab is 'overview' or 'subcontracts') */}
                {(activeTab === 'overview' || activeTab === 'subcontracts') && (
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-teal-600 dark:text-teal-400">
                                        <Briefcase className="w-5 h-5" />
                                    </div>
                                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                                        Trade Subcontractor Commitments &amp; Interim Certificates
                                    </h3>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Back-to-back specialized trade packages (asphalt, earthworks, MEP) with retention protection.
                                </p>
                            </div>
                            <Link
                                href="/contracts/subcontractors"
                                className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
                            >
                                <span>Subcontractor Registry</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Gross Certified</span>
                                <div className="text-base sm:text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
                                    {formatCurrency(totalSubcontractorGross)}
                                </div>
                                <span className="text-[11px] text-slate-400">Approved trade works</span>
                            </div>

                            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Retention Withheld</span>
                                <div className="text-base sm:text-lg font-black font-mono text-teal-600 dark:text-teal-400 mt-1">
                                    {formatCurrency(totalSubcontractorRetention)}
                                </div>
                                <span className="text-[11px] text-slate-400">Defects security buffer</span>
                            </div>

                            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Pending Sub Payouts</span>
                                <div className="text-base sm:text-lg font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
                                    {formatCurrency(pendingSubcontractorAmount)}
                                </div>
                                <span className="text-[11px] text-slate-400">{pendingSubcontractorCount} certificates awaiting payment</span>
                            </div>
                        </div>

                        {recentSubcontractorCertificates.length > 0 && (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {recentSubcontractorCertificates.map((sc) => (
                                    <div key={sc.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                                        <div>
                                            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                                <span>{sc.subcontractor?.name || 'Subcontractor'}</span>
                                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                    #{sc.certificate_number}
                                                </span>
                                            </div>
                                            <div className="text-[11px] text-slate-400 mt-0.5">
                                                {sc.project?.name || 'Project'} · {sc.work_description || 'Trade works'}
                                            </div>
                                        </div>
                                        <div className="text-right shrink-0">
                                            <div className="font-mono font-bold text-slate-900 dark:text-white">
                                                {formatCurrency(sc.net_payable)}
                                            </div>
                                            <div className="text-[10px] text-teal-600 dark:text-teal-400">
                                                Retention: {formatCurrency(sc.retention_amount)} ({sc.retention_percent}%)
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* 8. PENDING EXPENSE REQUISITIONS HUB (ACTIONABLE QUEUE) */}
                {pendingExpenses.length > 0 && (
                    <div className="rounded-2xl sm:rounded-3xl border border-amber-200 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/20 dark:from-amber-950/20 dark:via-slate-900 dark:to-slate-900 p-5 sm:p-7 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                                        Action Required
                                    </span>
                                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                                        Pending Expense Requisitions ({pendingExpenseCount})
                                    </h3>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Project vouchers awaiting CFO signature and financial clearance.
                                </p>
                            </div>
                            <Link
                                href="/admin/requests/finance"
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                            >
                                <span>Open Approvals Desk</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {pendingExpenses.map((exp) => (
                                <div
                                    key={exp.id}
                                    className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 shadow-xs flex flex-col justify-between gap-3"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-[10px] font-bold">
                                                {exp.category ? exp.category.toUpperCase() : 'GENERAL'}
                                            </span>
                                            <span className="text-[10px] text-slate-400 font-mono">
                                                {exp.expense_date ? <CalendarDate date={exp.expense_date} /> : 'Pending'}
                                            </span>
                                        </div>
                                        <div className="text-lg font-black text-slate-900 dark:text-white font-mono">
                                            {formatCurrency(exp.amount)}
                                        </div>
                                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1 truncate">
                                            {exp.description || 'Project expense claim'}
                                        </p>
                                        <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                                            <Building2 className="w-3 h-3 text-slate-400" />
                                            <span className="truncate">{exp.project?.name || 'Site Operations'}</span>
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
                                        <span className="text-[10px] text-slate-400">
                                            By: <strong className="text-slate-600 dark:text-slate-300">{exp.user?.name || 'Staff'}</strong>
                                        </span>
                                        <Link
                                            href="/admin/requests/finance"
                                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors"
                                        >
                                            Review
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* 9. PROJECT CAPITAL ALLOCATION, CERTIFIED REVENUE & PROFIT MATRIX */}
                {(activeTab === 'overview' || activeTab === 'projects') && (
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
                            <div>
                                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <Briefcase className="w-5 h-5 text-emerald-600" />
                                    <span>Project Capital Allocation, Cost Recovery &amp; Margin Ledger</span>
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Contract commitments, disbursed actuals, casual labor, subcontracts, certified IPCs, and profit margin analysis.
                                </p>
                            </div>

                            {/* FILTERS & SEARCH CONTROLS */}
                            <div className="flex flex-wrap items-center gap-3">
                                {/* Status Filter Pills */}
                                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
                                    <button
                                        onClick={() => setStatusFilter('all')}
                                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                            statusFilter === 'all'
                                                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900'
                                        }`}
                                    >
                                        All
                                    </button>
                                    <button
                                        onClick={() => setStatusFilter('critical')}
                                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                            statusFilter === 'critical'
                                                ? 'bg-rose-500 text-white shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-rose-600'
                                        }`}
                                    >
                                        Overrun (&gt;90%)
                                    </button>
                                    <button
                                        onClick={() => setStatusFilter('caution')}
                                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                            statusFilter === 'caution'
                                                ? 'bg-amber-500 text-slate-950 shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-amber-600'
                                        }`}
                                    >
                                        Caution (75-90%)
                                    </button>
                                    <button
                                        onClick={() => setStatusFilter('ontrack')}
                                        className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                            statusFilter === 'ontrack'
                                                ? 'bg-emerald-500 text-white shadow-xs'
                                                : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600'
                                        }`}
                                    >
                                        Healthy
                                    </button>
                                </div>

                                {/* Project Selector Dropdown */}
                                <select
                                    value={selectedProjectId}
                                    onChange={(e) => setSelectedProjectId(e.target.value)}
                                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                                >
                                    <option value="all">All Projects</option>
                                    {projectBreakdown.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>

                                {/* Search Bar */}
                                <div className="relative">
                                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        placeholder="Search project or site..."
                                        value={projectSearch}
                                        onChange={(e) => setProjectSearch(e.target.value)}
                                        className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                    />
                                </div>

                                <Link
                                    href="/finance/projects"
                                    className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline shrink-0"
                                >
                                    Projects Hub &rarr;
                                </Link>
                            </div>
                        </div>

                        {filteredProjects.length === 0 ? (
                            <div className="py-12 text-center text-xs text-slate-400">
                                No project portfolio records match your filter criteria.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px]">
                                            <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('budget')}>
                                                Project &amp; Location
                                            </th>
                                            <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('budget')}>
                                                Contract Budget {sortBy === 'budget' && (sortOrder === 'desc' ? '▼' : '▲')}
                                            </th>
                                            <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('spent')}>
                                                Direct Spend {sortBy === 'spent' && (sortOrder === 'desc' ? '▼' : '▲')}
                                            </th>
                                            <th className="pb-3 font-bold">Casual Labor</th>
                                            <th className="pb-3 font-bold">Subcontracts</th>
                                            <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('revenue')}>
                                                Certified IPC {sortBy === 'revenue' && (sortOrder === 'desc' ? '▼' : '▲')}
                                            </th>
                                            <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('margin')}>
                                                Gross Margin {sortBy === 'margin' && (sortOrder === 'desc' ? '▼' : '▲')}
                                            </th>
                                            <th className="pb-3 font-bold cursor-pointer select-none" onClick={() => handleSort('burn')}>
                                                Burn Gauge {sortBy === 'burn' && (sortOrder === 'desc' ? '▼' : '▲')}
                                            </th>
                                            <th className="pb-3 font-bold text-right">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                        {filteredProjects.map((p) => {
                                            const pct = p.usage_pct || 0;
                                            const isOverrun = pct > 90;
                                            const isCaution = pct > 75 && !isOverrun;
                                            const isProfitable = (p.gross_profit || 0) >= 0;

                                            return (
                                                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                                                    <td className="py-3 pr-3">
                                                        <div className="font-bold text-slate-900 dark:text-white">
                                                            {p.name}
                                                        </div>
                                                        <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                            <Building2 className="w-3 h-3 text-slate-400" />
                                                            <span>{p.location}</span>
                                                        </div>
                                                    </td>
                                                    <td className="py-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                                                        {formatCurrency(p.budget)}
                                                    </td>
                                                    <td className="py-3 font-mono font-bold text-amber-600 dark:text-amber-400">
                                                        {formatCurrency(p.spent)}
                                                    </td>
                                                    <td className="py-3 font-mono font-semibold text-purple-600 dark:text-purple-400">
                                                        {formatCurrency(p.casual_labor || 0)}
                                                    </td>
                                                    <td className="py-3 font-mono font-semibold text-teal-600 dark:text-teal-400">
                                                        {formatCurrency(p.subcontractor_cost || 0)}
                                                    </td>
                                                    <td className="py-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                                        {formatCurrency(p.certified_revenue || 0)}
                                                    </td>
                                                    <td className="py-3 font-mono">
                                                        <div className={`font-bold ${isProfitable ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                                            {formatCurrency(p.gross_profit || 0)}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400">
                                                            {p.margin_pct || 0}% margin
                                                        </div>
                                                    </td>
                                                    <td className="py-3 min-w-[120px]">
                                                        <div className="flex items-center justify-between text-[10px] font-mono mb-1 text-slate-500">
                                                            <span>{pct}%</span>
                                                        </div>
                                                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full ${
                                                                    isOverrun
                                                                        ? 'bg-rose-500'
                                                                        : isCaution
                                                                        ? 'bg-amber-500'
                                                                        : 'bg-emerald-500'
                                                                }`}
                                                                style={{ width: `${Math.min(100, pct)}%` }}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td className="py-3 text-right">
                                                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                                            isOverrun
                                                                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60'
                                                                : isCaution
                                                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60'
                                                                : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60'
                                                        }`}>
                                                            {p.status_label || (isOverrun ? 'Critical Overrun' : (isCaution ? 'Caution Buffer' : 'On Target'))}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* 10. RECENT APPROVED TRANSACTIONS & FIELD VOUCHERS LEDGER */}
                {(activeTab === 'overview' || activeTab === 'vouchers') && (
                    <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                            <div>
                                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <CreditCard className="w-5 h-5 text-teal-600" />
                                    <span>Recent Approved Disbursements &amp; Vouchers</span>
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    Verified expense transactions with instant printable vouchers and field receipts.
                                </p>
                            </div>
                            <Link
                                href="/finance/expenses"
                                className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                            >
                                Full Expense Register &rarr;
                            </Link>
                        </div>

                        {recentTransactions.length === 0 ? (
                            <div className="py-8 text-center text-xs text-slate-400">
                                No approved financial transactions recorded yet.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                                {recentTransactions.map((tx) => (
                                    <div key={tx.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                                                <CheckCircle2 className="w-5 h-5" />
                                            </div>
                                            <div>
                                                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                                    <span>{tx.description || 'Project Expenditure'}</span>
                                                    {tx.reference_no && (
                                                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                                            #{tx.reference_no}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                                                    <span>{tx.project?.name || 'General Project'}</span>
                                                    <span>·</span>
                                                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                                                        {tx.category ? tx.category.toUpperCase() : 'EXPENSE'}
                                                    </span>
                                                    <span>·</span>
                                                    <span>{tx.expense_date ? <CalendarDate date={tx.expense_date} /> : 'Today'}</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                            <div className="text-right">
                                                <div className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                                                    {formatCurrency(tx.amount)}
                                                </div>
                                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center justify-end gap-1">
                                                    <ShieldCheck className="w-3 h-3" />
                                                    Authorized
                                                </span>
                                            </div>
                                            <a
                                                href={`/finance/expenses/${tx.id}/print`}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                                                title="Print Expense Voucher"
                                            >
                                                <Printer className="w-4 h-4" />
                                            </a>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
