import { Search } from 'lucide-react';
import { Link } from '@inertiajs/react';

export default function StockAlerts({ allAlertItems, filteredAlerts, itemSearch, setItemSearch }) {
    return (
        <div className="rounded-2xl sm:rounded-3xl border border-rose-200 dark:border-rose-900/60 bg-gradient-to-br from-rose-50/50 via-white to-rose-50/20 dark:from-rose-950/20 dark:via-slate-900 dark:to-slate-900 p-5 sm:p-7 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider">
                            Immediate Attention
                        </span>
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                            Critical Stock &amp; Depletion Alerts ({allAlertItems.length})
                        </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Items that have hit zero balance or breached safety replenishment thresholds.
                    </p>
                </div>

                <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search alerts..."
                        value={itemSearch}
                        onChange={(e) => setItemSearch(e.target.value)}
                        className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-rose-500"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAlerts.slice(0, 6).map((item) => (
                    <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/70 shadow-xs flex flex-col justify-between gap-3"
                    >
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-2">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                    item.isZero
                                        ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                                        : 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                                }`}>
                                    {item.isZero ? 'OUT OF STOCK' : 'LOW STOCK'}
                                </span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                    ID: #{item.id}
                                </span>
                            </div>

                            <h4 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                                {item.name}
                            </h4>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                                {item.category || 'General Materials'}
                            </div>

                            <div className="mt-3 flex items-baseline gap-2">
                                <span className={`text-2xl font-black font-mono ${
                                    item.isZero ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                                }`}>
                                    {item.quantity}
                                </span>
                                <span className="text-xs text-slate-500 font-semibold">
                                    {item.unit || 'units'} available
                                </span>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
                            <span className="text-[10px] text-slate-400">
                                Buffer: &le; 5 units
                            </span>
                            <Link
                                href={`/inventory/items/${item.id}/edit`}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] transition-colors"
                            >
                                Restock SKU
                            </Link>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
