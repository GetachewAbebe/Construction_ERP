import { useState, useMemo } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CashFlowChart from '@/Components/Charts/CashFlowChart';
import Card from '@/Components/ui/Card';
import DonutBreakdownChart from '@/Components/Dashboard/DonutBreakdownChart';


import ClientBillingPanel from '@/Components/Dashboard/Finance/ClientBillingPanel';
import ExecutiveKpis from '@/Components/Dashboard/Finance/ExecutiveKpis';
import FinanceHero from '@/Components/Dashboard/Finance/FinanceHero';
import MusterRollExplainer from '@/Components/Dashboard/Finance/MusterRollExplainer';
import PendingExpensesPanel from '@/Components/Dashboard/Finance/PendingExpensesPanel';
import ProjectPortfolio from '@/Components/Dashboard/Finance/ProjectPortfolio';
import RecentVouchers from '@/Components/Dashboard/Finance/RecentVouchers';
import SectionTabs from '@/Components/Dashboard/Finance/SectionTabs';
import SubcontractPanel from '@/Components/Dashboard/Finance/SubcontractPanel';
import WorkforcePanel from '@/Components/Dashboard/Finance/WorkforcePanel';
import { formatCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function FinanceDashboard({
    totalProjects = 0,
    totalBudget = 0,
    totalExpenses = 0,
    usagePercentage = 0,
    pendingExpenseCount = 0,
    pendingExpenses = [],
    recentTransactions = [],
    expenseCategories = [],
    monthlyCashFlow = [],
    projectBreakdown = [],
    // Net Treasury Liquidity
    totalCashInflows = 0,
    totalCashOutflows = 0,
    netCashPosition = 0,
    // Client Billing (IPC) Metrics
    totalCertifiedRevenue = 0,
    totalClientCollected = 0,
    outstandingReceivables = 0,
    totalRetentionHeld = 0,
    pendingIpcCount = 0,
    recentCertificates = [],
    // Subcontractor Commitments & Retentions
    totalSubcontractorGross = 0,
    totalSubcontractorRetention = 0,
    pendingSubcontractorCount = 0,
    pendingSubcontractorAmount = 0,
    recentSubcontractorCertificates = [],
    // Workforce Payroll & Casual Labor Metrics
    permanentStaffMonthlyPayroll = 0,
    activeEmployeesCount = 0,
    totalCasualLaborPaid = 0,
    pendingMusterRollPayout = 0,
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


    return (
        <AuthenticatedLayout title="Finance Treasury & Executive Command" header="Financial Treasury">
            <Head title="Enterprise Financial Hub" />

            <div className="space-y-6">
                {/* 1. HERO EXECUTIVE HEADER & COMMAND CENTER */}
                <FinanceHero
                    netCashPosition={netCashPosition}
                    totalCashInflows={totalCashInflows}
                    totalCashOutflows={totalCashOutflows}
                    totalRetentionHeld={totalRetentionHeld}
                />

                {/* 2. MUSTER ROLL EXPLAINER ACCORDION / CALLOUT */}
                <MusterRollExplainer setShowMusterExplainer={setShowMusterExplainer} showMusterExplainer={showMusterExplainer} />

                {/* 3. INTERACTIVE SECTION TABS */}
                <SectionTabs
                    activeTab={activeTab}
                    outstandingReceivables={outstandingReceivables}
                    pendingSubcontractorCount={pendingSubcontractorCount}
                    setActiveTab={setActiveTab}
                />

                {/* 4. 6 CORE EXECUTIVE KPI TILES */}
                <ExecutiveKpis
                    activeEmployeesCount={activeEmployeesCount}
                    outstandingReceivables={outstandingReceivables}
                    pendingIpcCount={pendingIpcCount}
                    pendingMusterRollPayout={pendingMusterRollPayout}
                    permanentStaffMonthlyPayroll={permanentStaffMonthlyPayroll}
                    setActiveTab={setActiveTab}
                    totalBudget={totalBudget}
                    totalCasualLaborPaid={totalCasualLaborPaid}
                    totalCertifiedRevenue={totalCertifiedRevenue}
                    totalClientCollected={totalClientCollected}
                    totalExpenses={totalExpenses}
                    totalProjects={totalProjects}
                    usagePercentage={usagePercentage}
                />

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
                                <Card title="Client receipts and approved expenses" description="Last six months, ETB" className="h-full"><CashFlowChart data={monthlyCashFlow} labels={{ received: 'Received from clients', paid: 'Approved expenses' }} /></Card>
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
                            <ClientBillingPanel
                                outstandingReceivables={outstandingReceivables}
                                recentCertificates={recentCertificates}
                                totalCertifiedRevenue={totalCertifiedRevenue}
                                totalClientCollected={totalClientCollected}
                                totalRetentionHeld={totalRetentionHeld}
                            />
                        )}

                        {/* PILLAR 2: WORKFORCE PAYROLL & CASUAL LABOR */}
                        {(activeTab === 'overview' || activeTab === 'labor') && (
                            <WorkforcePanel
                                permanentStaffMonthlyPayroll={permanentStaffMonthlyPayroll}
                                recentMusterRolls={recentMusterRolls}
                                totalCasualLaborPaid={totalCasualLaborPaid}
                                totalWorkforceBurn={totalWorkforceBurn}
                            />
                        )}
                    </div>
                )}

                {/* 7. SUBCONTRACTOR COMMITMENTS SECTION (When activeTab is 'overview' or 'subcontracts') */}
                {(activeTab === 'overview' || activeTab === 'subcontracts') && (
                    <SubcontractPanel
                        pendingSubcontractorAmount={pendingSubcontractorAmount}
                        pendingSubcontractorCount={pendingSubcontractorCount}
                        recentSubcontractorCertificates={recentSubcontractorCertificates}
                        totalSubcontractorGross={totalSubcontractorGross}
                        totalSubcontractorRetention={totalSubcontractorRetention}
                    />
                )}

                {/* 8. PENDING EXPENSE REQUISITIONS HUB (ACTIONABLE QUEUE) */}
                {pendingExpenses.length > 0 && (
                    <PendingExpensesPanel pendingExpenseCount={pendingExpenseCount} pendingExpenses={pendingExpenses} />
                )}

                {/* 9. PROJECT CAPITAL ALLOCATION, CERTIFIED REVENUE & PROFIT MATRIX */}
                {(activeTab === 'overview' || activeTab === 'projects') && (
                    <ProjectPortfolio
                        filteredProjects={filteredProjects}
                        handleSort={handleSort}
                        projectBreakdown={projectBreakdown}
                        projectSearch={projectSearch}
                        selectedProjectId={selectedProjectId}
                        setProjectSearch={setProjectSearch}
                        setSelectedProjectId={setSelectedProjectId}
                        setStatusFilter={setStatusFilter}
                        sortBy={sortBy}
                        sortOrder={sortOrder}
                        statusFilter={statusFilter}
                    />
                )}

                {/* 10. RECENT APPROVED TRANSACTIONS & FIELD VOUCHERS LEDGER */}
                {(activeTab === 'overview' || activeTab === 'vouchers') && (
                    <RecentVouchers recentTransactions={recentTransactions} />
                )}
            </div>
        </AuthenticatedLayout>
    );
}
