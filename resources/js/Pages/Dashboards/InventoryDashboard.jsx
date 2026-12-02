import { Link } from '@inertiajs/react';
import { ChevronRight, ClipboardList, Plus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ApprovalList from '@/Components/Dashboard/Admin/ApprovalList';
import AttentionList from '@/Components/Dashboard/Admin/AttentionList';
import ActiveLoans from '@/Components/Dashboard/Inventory/ActiveLoans';
import DeliveryList from '@/Components/Dashboard/Inventory/DeliveryList';
import FleetCard from '@/Components/Dashboard/Inventory/FleetCard';
import ReorderList from '@/Components/Dashboard/Inventory/ReorderList';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import PageHeader from '@/Components/ui/PageHeader';
import StatTile from '@/Components/ui/StatTile';
import { number, shortMoney } from '@/lib/format';

/** One step of the request-to-delivery pipeline. */
function Step({ label, count, note, href, alert = false }) {
    return (
        <Link href={href} className="group flex items-center gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50">
            <span className={`w-8 text-right text-lg font-semibold tabular-nums ${alert && count > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{number(count)}</span>
            <span className="min-w-0 flex-1">
                <span className="block text-sm text-slate-700 dark:text-slate-200">{label}</span>
                {note && <span className="block text-xs text-slate-500 dark:text-slate-400">{note}</span>}
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600" aria-hidden />
        </Link>
    );
}

export default function InventoryDashboard({ stock, procurement, fleet, reorder, deliveries, approvals, attention, activeLoansList = [] }) {
    const waiting = approvals.reduce((sum, item) => sum + item.count, 0);

    return (
        <AuthenticatedLayout title="Inventory">
            <div className="space-y-6">
                <PageHeader
                    title="Inventory"
                    description="Stock, purchasing and the equipment fleet."
                    actions={(
                        <>
                            <Button href="/inventory/requisitions/create" variant="secondary" icon={ClipboardList}>Requisition</Button>
                            <Button href="/inventory/goods-receiving/create" icon={Plus}>Goods receipt</Button>
                        </>
                    )}
                />

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile
                        label="Stock value"
                        value={shortMoney(stock.value)}
                        note={stock.uncosted > 0 ? `${number(stock.uncosted)} items have no cost` : `${number(stock.items)} items, in the ledger`}
                        negative={stock.uncosted > 0}
                        href="/inventory/valuation"
                    />
                    <StatTile
                        label="To reorder"
                        value={number(stock.toReorder + stock.outOfStock)}
                        note={`${number(stock.outOfStock)} out of stock`}
                        negative={stock.outOfStock > 0}
                        href="/inventory/items?status=low_stock"
                    />
                    <StatTile
                        label="On order"
                        value={shortMoney(procurement.openOrderValue)}
                        note={`${number(procurement.ordersAwaitingDelivery)} orders · ${number(procurement.deliveriesOverdue)} late`}
                        negative={procurement.deliveriesOverdue > 0}
                        href="/inventory/purchase-orders"
                    />
                    <StatTile
                        label="Machines available"
                        value={`${number(fleet.operational + fleet.standby)} / ${number(fleet.total)}`}
                        note={`${number(fleet.breakdown)} broken down · ${number(fleet.serviceDue)} due for service`}
                        negative={fleet.breakdown > 0}
                        href="/inventory/equipment"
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

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card title="Purchasing" description="From request to delivery" flush>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800">
                            <Step label="Requisitions to approve" count={procurement.requisitionsPending} href="/inventory/requisitions?status=pending" />
                            <Step label="Approved requisitions to order" count={procurement.requisitionsToOrder} href="/inventory/requisitions?status=approved" />
                            <Step label="Orders to approve" count={procurement.ordersPendingApproval} href="/inventory/purchase-orders?status=pending_approval" />
                            <Step label="Orders awaiting delivery" count={procurement.ordersAwaitingDelivery} note={`${shortMoney(procurement.openOrderValue)} still to arrive`} href="/inventory/purchase-orders?status=issued" />
                            <Step label="Deliveries late" count={procurement.deliveriesOverdue} href="/inventory/purchase-orders" alert />
                        </div>
                    </Card>
                    <Card title="Expected deliveries" link={{ href: '/inventory/purchase-orders', label: 'All orders' }} flush>
                        <DeliveryList orders={deliveries} />
                    </Card>
                    <Card title="Reorder" description="At or below the reorder level" link={{ href: '/inventory/items?status=low_stock', label: 'All items' }} flush>
                        <ReorderList items={reorder} />
                    </Card>
                </div>

                <div className="grid gap-6 xl:grid-cols-5">
                    <div className="min-w-0 xl:col-span-2"><FleetCard fleet={fleet} /></div>
                    <div className="min-w-0 xl:col-span-3"><ActiveLoans activeLoansList={activeLoansList} /></div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
