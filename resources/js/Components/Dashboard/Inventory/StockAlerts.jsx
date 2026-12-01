import { Search } from 'lucide-react';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';
import StatusBadge from '@/Components/ui/StatusBadge';
import { number } from '@/lib/format';

export default function StockAlerts({ allAlertItems = [], filteredAlerts = [], itemSearch, setItemSearch }) {
    return (
        <Card
            title={`Critical stock & depletion alerts (${number(allAlertItems.length)})`}
            description="Items that have hit zero balance or breached safety replenishment thresholds."
            link={{ href: '/inventory/items', label: 'All items' }}
            flush
        >
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800">
                <div className="relative max-w-xs">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search alerts..."
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-600"
                    />
                </div>
            </div>

            {filteredAlerts.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    No stock alert items match your search.
                </div>
            ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAlerts.slice(0, 6).map((item) => (
                        <div
                            key={item.id}
                            className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                        >
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                        {item.name}
                                    </span>
                                    <StatusBadge
                                        status={item.isZero ? 'rejected' : 'pending'}
                                        label={item.isZero ? 'Out of stock' : 'Low stock'}
                                    />
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {item.category || 'General Materials'} · ID #{item.id}
                                </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                <div className="text-right">
                                    <div className={`text-sm font-semibold tabular-nums ${
                                        item.isZero
                                            ? 'text-rose-700 dark:text-rose-400'
                                            : 'text-amber-700 dark:text-amber-400'
                                    }`}>
                                        {number(item.quantity)} {item.unit || 'units'}
                                    </div>
                                    <div className="text-[11px] text-slate-400">Buffer &le; 5 units</div>
                                </div>
                                <Button href={`/inventory/items/${item.id}/edit`} variant="secondary">
                                    Restock
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}
