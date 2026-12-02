import { FileText, UserPlus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CashFlowChart from '@/Components/Charts/CashFlowChart';
import ActivityList from '@/Components/Dashboard/Admin/ActivityList';
import ApprovalList from '@/Components/Dashboard/Admin/ApprovalList';
import AttentionList from '@/Components/Dashboard/Admin/AttentionList';
import PeopleCard from '@/Components/Dashboard/Admin/PeopleCard';
import ProjectTable from '@/Components/Dashboard/Admin/ProjectTable';
import RecentExpenses from '@/Components/Dashboard/Admin/RecentExpenses';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PageHeader from '@/Components/ui/PageHeader';
import StatTile from '@/Components/ui/StatTile';
import { monthChange, shortMoney } from '@/lib/format';

export default function AdminDashboard({ approvals, attention, money, history, cashMovements, projects, people, recentExpenses, activity }) {
    const waiting = approvals.reduce((sum, item) => sum + item.count, 0);

    return (
        <AuthenticatedLayout title="Dashboard">
            <div className="space-y-6">
                <PageHeader
                    title="Dashboard"
                    description="The company at a glance."
                    actions={(
                        <>
                            <Button href="/projects/daily-reports" variant="secondary" icon={FileText}>Site reports</Button>
                            <Button href="/admin/users/create" variant="secondary" icon={UserPlus}>Add user</Button>
                        </>
                    )}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile label="Cash and bank" value={shortMoney(money.cash)} negative={money.cash < 0} note={money.cash < 0 ? 'Below zero: check opening balances' : 'vs last month'} trend={monthChange(history.cash, 'good')} spark={history.cash} href="/finance/ledger/balance-sheet" />
                    <StatTile label="Owed by clients" value={shortMoney(money.owedByClients)} note={`${shortMoney(money.retentionHeld)} retention held`} trend={monthChange(history.receivable, 'warn')} spark={history.receivable} href="/finance/receivables" />
                    <StatTile label="Owed to suppliers" value={shortMoney(money.owedToSuppliers)} note={`${shortMoney(money.accrued)} unpaid expenses`} trend={monthChange(history.payable, 'warn')} spark={history.payable} href="/finance/payables" />
                    <StatTile label="Approved expenses this month" value={shortMoney(money.spentThisMonth)} note={`${shortMoney(money.spentLastMonth)} last month`} spark={money.spentHistory} href="/finance/expenses" />
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card title="Waiting for your approval" description={waiting > 0 ? `${waiting} ${waiting === 1 ? 'document' : 'documents'}` : undefined} flush>
                        <ApprovalList approvals={approvals} />
                    </Card>
                    <Card title="Needs attention" flush>
                        <AttentionList items={attention} />
                    </Card>
                </div>

                <Card title="Running projects" link={{ href: '/finance/projects', label: 'All projects' }} flush>
                    <ProjectTable projects={projects} />
                </Card>

                <div className="grid gap-6 xl:grid-cols-5">
                    <Card title="Cash and bank movements" description="Last six months, ETB" className="xl:col-span-3">
                        <CashFlowChart data={cashMovements} />
                    </Card>
                    <div className="min-w-0 xl:col-span-2"><PeopleCard people={people} /></div>
                </div>

                <div className="grid gap-6 xl:grid-cols-5">
                    <Card title="Latest expenses" link={{ href: '/finance/expenses', label: 'All expenses' }} className="xl:col-span-3" flush>
                        <RecentExpenses expenses={recentExpenses} />
                    </Card>
                    <Card title="Latest activity" link={{ href: '/admin/activity-logs', label: 'Activity log' }} className="xl:col-span-2" flush>
                        <ActivityList activity={activity} />
                    </Card>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
