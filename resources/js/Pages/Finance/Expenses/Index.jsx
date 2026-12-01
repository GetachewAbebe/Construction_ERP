import { useState } from 'react';
import { router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { FileSpreadsheet, PlusCircle } from 'lucide-react';
import ExpenseAnalytics from '@/Components/Expenses/ExpenseAnalytics';
import ExpenseFilters from '@/Components/Expenses/ExpenseFilters';
import ExpenseKpis from '@/Components/Expenses/ExpenseKpis';
import ExpensesTable from '@/Components/Expenses/ExpensesTable';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PageHeader from '@/Components/ui/PageHeader';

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
    const exportParams = new URLSearchParams(
        Object.entries({ q: search, status: selectedStatus, project_id: selectedProject }).filter(([, v]) => v !== ''),
    ).toString();
    const exportHref = exportParams ? `/finance/expenses/export?${exportParams}` : '/finance/expenses/export';

    return (
        <AuthenticatedLayout title="Expenses">
            <div className="space-y-6">
                <PageHeader
                    title="Expenses & Payment Vouchers"
                    description="Track site expenditures, material purchases, and petty cash vouchers."
                    actions={(
                        <>
                            <a
                                href={exportHref}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                            >
                                <FileSpreadsheet className="w-4 h-4 text-emerald-600" aria-hidden />
                                <span>Export CSV</span>
                            </a>
                            <Button href="/finance/expenses/create" icon={PlusCircle}>
                                Log voucher
                            </Button>
                        </>
                    )}
                />

                <ExpenseKpis stats={stats} />

                <ExpenseAnalytics
                    categoryBreakdown={categoryBreakdown}
                    handleStatusPill={handleStatusPill}
                    selectedStatus={selectedStatus}
                    stats={stats}
                />

                <Card>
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
                </Card>

                <ExpensesTable expenseList={expenseList} expenses={expenses} />
            </div>
        </AuthenticatedLayout>
    );
}
