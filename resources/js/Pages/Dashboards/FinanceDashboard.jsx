import { FileText, Plus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import CashFlowChart from '@/Components/Charts/CashFlowChart';
import ApprovalList from '@/Components/Dashboard/Admin/ApprovalList';
import AttentionList from '@/Components/Dashboard/Admin/AttentionList';
import AgingCard from '@/Components/Dashboard/Finance/AgingCard';
import WipTable from '@/Components/Dashboard/Finance/WipTable';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PageHeader from '@/Components/ui/PageHeader';
import StatTile from '@/Components/ui/StatTile';
import { monthChange, shortMoney } from '@/lib/format';

export default function FinanceDashboard({ position, monthly, aging, projects, approvals, attention }) {
    const waiting = approvals.reduce((sum, item) => sum + item.count, 0);
    const underBilled = projects.reduce((sum, p) => sum + Math.min(0, p.overUnderBilled ?? 0), 0);
    const losing = projects.filter((p) => p.projectedMargin !== null && p.projectedMargin < 0).length;

    return (
        <AuthenticatedLayout title="Finance">
            <div className="space-y-6">
                <PageHeader
                    title="Finance"
                    description="Balances and results from the general ledger; commitments from open documents."
                    actions={(
                        <>
                            <Button href="/finance/ledger/balance-sheet" variant="secondary">Balance sheet</Button>
                            <Button href="/finance/client-certificates/create" variant="secondary" icon={FileText}>Client certificate</Button>
                            <Button href="/finance/expenses/create" icon={Plus}>Expense</Button>
                        </>
                    )}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile
                        label="Cash and bank"
                        value={shortMoney(position.cash)}
                        negative={position.cash < 0}
                        note={position.cash < 0 ? 'Below zero: check opening balances' : 'vs last month'}
                        trend={monthChange(position.history.cash, 'good')}
                        spark={position.history.cash}
                        href="/finance/ledger/balance-sheet"
                    />
                    <StatTile
                        label="Owed by clients"
                        value={shortMoney(position.receivable)}
                        note={`${shortMoney(position.retention)} retention held`}
                        trend={monthChange(position.history.receivable, 'warn')}
                        spark={position.history.receivable}
                        href="/finance/receivables"
                    />
                    <StatTile
                        label="Owed to suppliers and subcontractors"
                        value={shortMoney(position.payable)}
                        note={`${shortMoney(position.accrued)} unpaid expenses · ${shortMoney(position.taxesOwed)} taxes`}
                        trend={monthChange(position.history.payable, 'warn')}
                        spark={position.history.payable}
                        href="/finance/payables"
                    />
                    <StatTile
                        label="Profit this financial year"
                        value={shortMoney(position.profit)}
                        negative={position.profit < 0}
                        note={`${shortMoney(position.revenue)} revenue · since ${position.periodStart}`}
                        trend={{ label: `${position.margin}% margin`, tone: position.profit < 0 ? 'bad' : 'good' }}
                        spark={monthly.map((m) => m.revenue - m.cost)}
                        href="/finance/ledger/profit-loss"
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                    <Card title="Waiting for your approval" description={waiting > 0 ? `${waiting} ${waiting === 1 ? 'document' : 'documents'}` : undefined} flush>
                        <ApprovalList approvals={approvals} />
                    </Card>
                    <Card title="Needs attention" flush>
                        <AttentionList items={attention} />
                    </Card>
                </div>

                <div className="grid gap-6 xl:grid-cols-5">
                    <Card title="Revenue and cost" description="Posted to the ledger, last six months, ETB" className="xl:col-span-3">
                        <CashFlowChart data={monthly} labels={{ revenue: 'Revenue', cost: 'Cost' }} empty="Nothing posted in the last six months." />
                    </Card>
                    <div className="min-w-0 xl:col-span-2"><AgingCard aging={aging} /></div>
                </div>

                <Card
                    title="Work in progress"
                    description={[
                        `${projects.length} open ${projects.length === 1 ? 'project' : 'projects'}`,
                        underBilled < 0 ? `${shortMoney(-underBilled)} of work not yet billed` : null,
                        losing > 0 ? `${losing} heading for a loss` : null,
                    ].filter(Boolean).join(' · ')}
                    link={{ href: '/finance/projects', label: 'All projects' }}
                    flush
                >
                    <WipTable projects={projects} />
                </Card>
            </div>
        </AuthenticatedLayout>
    );
}
