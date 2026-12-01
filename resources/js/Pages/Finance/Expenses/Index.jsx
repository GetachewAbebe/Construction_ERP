import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    Receipt,
    PlusCircle,
    FileSpreadsheet,
} from 'lucide-react';
import ExpenseAnalytics from '@/Components/Expenses/ExpenseAnalytics';
import ExpenseFilters from '@/Components/Expenses/ExpenseFilters';
import ExpenseKpis from '@/Components/Expenses/ExpenseKpis';
import ExpensesTable from '@/Components/Expenses/ExpensesTable';

export default function Index({
    expenses,
    stats = {
        total_expenses: 0,
        approved_amount: 0,
        pending_amount: 0,
        pending_count: 0,
        approved_count: 0,
        rejected_count: 0,
        this_month_amount: 0,
    },
    categoryBreakdown = [],
    projects = [],
    status = '',
    projectId = '',
    q = '',
}) {
    const [search, setSearch] = useState(q);
    const [selectedStatus, setSelectedStatus] = useState(status);
    const [selectedProject, setSelectedProject] = useState(projectId);

    const handleFilter = (e) => {
        if (e) e.preventDefault();
        router.get('/finance/expenses', {
            q: search,
            status: selectedStatus,
            project_id: selectedProject,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleStatusPill = (st) => {
        setSelectedStatus(st);
        router.get('/finance/expenses', {
            q: search,
            status: st,
            project_id: selectedProject,
        }, {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleClear = () => {
        setSearch('');
        setSelectedStatus('');
        setSelectedProject('');
        router.get('/finance/expenses');
    };

    const expenseList = expenses?.data || [];

    return (
        <AuthenticatedLayout title="Expenditures & Vouchers Command" header="Finance & Operations">
            <Head title="Expenditures & Payment Vouchers Dashboard" />

            <div className="space-y-6">
                {/* 1. Master Header with Action Toolbar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Treasury &amp; Disbursements</span>
                            <span>•</span>
                            <span className="text-slate-400">Expense Ledger</span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white mt-1">
                            Site Expenditures &amp; Payment Vouchers
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                            Real-time tracking of procurement purchases, site logistics, material expenses, and petty cash vouchers.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 self-start sm:self-auto">
                        <a
                            href="/finance/expenses/export"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                            title="Export all expense records to CSV"
                        >
                            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                            <span>Export CSV</span>
                        </a>

                        <Link
                            href="/finance/expenses/create"
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition-all cursor-pointer"
                        >
                            <PlusCircle className="w-4 h-4" />
                            <span>Log Voucher</span>
                        </Link>
                    </div>
                </div>

                {/* 2. Executive KPI Dashboard Strip */}
                <ExpenseKpis stats={stats} />

                {/* 3. Visual Analytics Section: Category Breakdown Donut & Voucher Status Distribution */}
                <ExpenseAnalytics
                    categoryBreakdown={categoryBreakdown}
                    handleStatusPill={handleStatusPill}
                    selectedStatus={selectedStatus}
                    stats={stats}
                />

                {/* 4. Filter & Search Controls */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                    <ExpenseFilters
                        handleClear={handleClear}
                        handleFilter={handleFilter}
                        projects={projects}
                        search={search}
                        selectedProject={selectedProject}
                        selectedStatus={selectedStatus}
                        setSearch={setSearch}
                        setSelectedProject={setSelectedProject}
                        setSelectedStatus={setSelectedStatus}
                    />
                </div>

                {/* 5. Expenditures Registry Table */}
                <ExpensesTable expenseList={expenseList} expenses={expenses} />
            </div>
        </AuthenticatedLayout>
    );
}
