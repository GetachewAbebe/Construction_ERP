import { Link } from '@inertiajs/react';
import { Truck } from 'lucide-react';

export default function StockAndFleet({
    fleetHealthPct,
    fleetMaintenance,
    fleetOperational,
    fleetServiceDue,
    fleetStandby,
    fleetTotal,
    healthPercentage,
    stableItemsCount,
    topItems,
}) {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Top Stock Levels Visual Bar Chart */}
            <div className="lg:col-span-7 rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs flex flex-col justify-between">
                <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                        <div>
                            <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                Top Material Stock Levels
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                Warehouse inventory balances against replenishment thresholds.
                            </p>
                        </div>
                        <Link
                            href="/inventory/items"
                            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                        >
                            Full Catalog &rarr;
                        </Link>
                    </div>

                    {topItems.length === 0 ? (
                        <div className="py-12 text-center text-xs text-slate-400">
                            No material items recorded in inventory.
                        </div>
                    ) : (
                        <div className="space-y-3.5">
                            {topItems.slice(0, 6).map((item, idx) => {
                                const qty = Number(item.quantity || 0);
                                const maxQty = Math.max(...topItems.map(i => Number(i.quantity || 0)), 50);
                                const pct = Math.min(100, Math.round((qty / maxQty) * 100));
                                const isLow = qty <= 5;

                                return (
                                    <div key={idx} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-bold text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-[280px]">
                                                {item.name}
                                            </span>
                                            <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                                                {qty} {item.unit || 'units'}
                                            </span>
                                        </div>
                                        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    isLow
                                                        ? 'bg-amber-500'
                                                        : 'bg-gradient-to-r from-blue-600 to-teal-500'
                                                }`}
                                                style={{ width: `${Math.max(5, pct)}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500">
                    <span>Catalog Stability: <strong className="text-slate-900 dark:text-white font-mono">{healthPercentage}%</strong></span>
                    <span>Healthy Stock: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{stableItemsCount}</strong> items</span>
                </div>
            </div>

            {/* Heavy Machinery Fleet Telemetry Widget */}
            <div className="lg:col-span-5 rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs flex flex-col justify-between">
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <Truck className="w-5 h-5 text-orange-500" />
                            <span>Plant &amp; Fleet Telemetry</span>
                        </h3>
                        <Link
                            href="/inventory/equipment"
                            className="text-xs font-bold text-orange-600 dark:text-orange-400 hover:underline"
                        >
                            Fleet Logs &rarr;
                        </Link>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/60 mb-4">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                            <span>Fleet Operational Capacity</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">{fleetHealthPct}%</span>
                        </div>
                        <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                                style={{ width: `${fleetHealthPct}%` }}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40">
                            <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400">Operational</span>
                            <div className="text-xl font-black text-emerald-900 dark:text-emerald-200 font-mono mt-0.5">
                                {fleetOperational}
                            </div>
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400">Active on site</span>
                        </div>

                        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40">
                            <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400">In Workshop</span>
                            <div className="text-xl font-black text-amber-900 dark:text-amber-200 font-mono mt-0.5">
                                {fleetMaintenance}
                            </div>
                            <span className="text-[10px] text-amber-600 dark:text-amber-400">Service / repair</span>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                            <span className="text-[10px] uppercase font-bold text-slate-600 dark:text-slate-400">Standby Reserve</span>
                            <div className="text-xl font-black text-slate-900 dark:text-white font-mono mt-0.5">
                                {fleetStandby}
                            </div>
                            <span className="text-[10px] text-slate-500">Ready to deploy</span>
                        </div>

                        <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40">
                            <span className="text-[10px] uppercase font-bold text-rose-700 dark:text-rose-400">Service Due</span>
                            <div className="text-xl font-black text-rose-900 dark:text-rose-200 font-mono mt-0.5">
                                {fleetServiceDue}
                            </div>
                            <span className="text-[10px] text-rose-600 dark:text-rose-400">&le; 25 hrs remaining</span>
                        </div>
                    </div>
                </div>

                <div className="pt-3 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                    <span className="text-slate-400">Total Machinery: <strong className="text-slate-900 dark:text-white font-mono">{fleetTotal}</strong></span>
                    <Link
                        href="/inventory/equipment?action=register"
                        className="text-orange-600 dark:text-orange-400 font-bold hover:underline"
                    >
                        + Register Equipment
                    </Link>
                </div>
            </div>
        </div>
    );
}
