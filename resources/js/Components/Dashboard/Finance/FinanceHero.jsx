import { FileText, Plus } from 'lucide-react';
import Button from '@/Components/ui/Button';
import PageHeader from '@/Components/ui/PageHeader';
import StatTile from '@/Components/ui/StatTile';
import { shortMoney } from '@/lib/format';

export default function FinanceHero({ netCashPosition, totalCashInflows, totalCashOutflows, totalRetentionHeld }) {
    return (
        <>
            <PageHeader
                title="Finance"
                description="Project budgets, client billing, subcontracts and wages."
                actions={(
                    <>
                        <Button href="/finance/client-certificates/create" variant="secondary" icon={FileText}>Client certificate</Button>
                        <Button href="/finance/expenses/create" icon={Plus}>Expense</Button>
                    </>
                )}
            />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile label="Received from clients" value={shortMoney(totalCashInflows)} href="/finance/receivables" />
                <StatTile label="Expenses and subcontracts" value={shortMoney(totalCashOutflows)} href="/finance/expenses" />
                <StatTile label="Received less spent" value={shortMoney(netCashPosition)} negative={netCashPosition < 0} />
                <StatTile label="Retention held by clients" value={shortMoney(totalRetentionHeld)} href="/finance/receivables" />
            </div>
        </>
    );
}
