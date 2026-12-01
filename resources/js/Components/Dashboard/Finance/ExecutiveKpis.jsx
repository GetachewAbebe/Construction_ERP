import StatTile from '@/Components/ui/StatTile';
import { number, shortMoney } from '@/lib/format';

export default function ExecutiveKpis({
    activeEmployeesCount,
    outstandingReceivables,
    pendingIpcCount,
    pendingMusterRollPayout,
    permanentStaffMonthlyPayroll,
    setActiveTab,
    totalBudget,
    totalCasualLaborPaid,
    totalCertifiedRevenue,
    totalClientCollected,
    totalExpenses,
    totalProjects,
    usagePercentage,
}) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatTile
                label="Project budgets"
                value={shortMoney(totalBudget)}
                note={`${number(totalProjects)} portfolios · Contract sum`}
                href="/finance/projects"
            />
            <StatTile
                label="Total disbursed"
                value={shortMoney(totalExpenses)}
                note={`${usagePercentage}% of total budget spent`}
                href="/finance/expenses"
            />
            <button
                type="button"
                onClick={() => setActiveTab('billing')}
                className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
            >
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Certified revenue (IPC)
                </div>
                <div className="text-2xl font-semibold tabular-nums mt-1.5 text-slate-900 dark:text-white">
                    {shortMoney(totalCertifiedRevenue)}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {number(pendingIpcCount)} IPC claims · View billing tab
                </div>
            </button>
            <StatTile
                label="Cash collected"
                value={shortMoney(totalClientCollected)}
                note={`${shortMoney(outstandingReceivables)} uncollected due`}
                href="/finance/client-certificates"
                negative={outstandingReceivables > 0}
            />
            <StatTile
                label="Monthly staff salaries"
                value={shortMoney(permanentStaffMonthlyPayroll)}
                note={`${number(activeEmployeesCount)} active staff · View payroll`}
                href="/hr/attendance/monthly-summary"
            />
            <StatTile
                label="Casual labor paid"
                value={shortMoney(totalCasualLaborPaid)}
                note={`${shortMoney(pendingMusterRollPayout)} muster awaiting`}
                href="/labor/muster-rolls"
            />
        </div>
    );
}
