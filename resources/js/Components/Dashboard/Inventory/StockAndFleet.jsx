import { Link } from '@inertiajs/react';
import Card from '@/Components/ui/Card';
import Meter from '@/Components/ui/Meter';
import { number } from '@/lib/format';

export default function StockAndFleet({
    fleetHealthPct,
    fleetMaintenance,
    fleetOperational,
    fleetServiceDue,
    fleetStandby,
    fleetTotal,
    healthPercentage,
    stableItemsCount,
    topItems = [],
}) {
    const maxQty = Math.max(...topItems.map((i) => Number(i.quantity || 0)), 50);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
                <Card
                    title="Top material stock levels"
                    description="Warehouse inventory balances against replenishment thresholds."
                    link={{ href: '/inventory/items', label: 'Full catalog' }}
                    className="flex-1 flex flex-col justify-between"
                >
                    {topItems.length === 0 ? (
                        <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                            No material items recorded in inventory.
                        </div>
                    ) : (
                        <div className="space-y-3.5">
                            {topItems.slice(0, 6).map((item, idx) => {
                                const qty = Number(item.quantity || 0);
                                const pct = Math.min(100, Math.round((qty / maxQty) * 100));
                                const isLow = qty <= 5;

                                return (
                                    <div key={item.id ?? idx} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-medium text-slate-900 dark:text-white truncate max-w-[200px] sm:max-w-[280px]">
                                                {item.name}
                                            </span>
                                            <span className="tabular-nums text-slate-600 dark:text-slate-300">
                                                {number(qty)} {item.unit || 'units'}
                                            </span>
                                        </div>
                                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all ${
                                                    isLow ? 'bg-amber-600' : 'bg-blue-700'
                                                }`}
                                                style={{ width: `${Math.max(5, pct)}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>
                            Catalog stability:{' '}
                            <strong className="font-medium text-slate-900 dark:text-white tabular-nums">
                                {healthPercentage}%
                            </strong>
                        </span>
                        <span>
                            Healthy stock:{' '}
                            <strong className="font-medium text-slate-900 dark:text-white tabular-nums">
                                {number(stableItemsCount)}
                            </strong>{' '}
                            items
                        </span>
                    </div>
                </Card>
            </div>

            <div className="lg:col-span-5 flex flex-col">
                <Card
                    title="Plant & fleet telemetry"
                    description={`${number(fleetTotal)} total machinery units registered.`}
                    link={{ href: '/inventory/equipment', label: 'Fleet logs' }}
                    className="flex-1 flex flex-col justify-between"
                >
                    <div className="space-y-4">
                        <Meter value={fleetHealthPct} label="Fleet operational capacity" />

                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                                <span className="text-xs text-slate-500 dark:text-slate-400">Operational</span>
                                <div className="text-lg font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                                    {number(fleetOperational)}
                                </div>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">Active on site</span>
                            </div>

                            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                                <span className="text-xs text-slate-500 dark:text-slate-400">In workshop</span>
                                <div className="text-lg font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                                    {number(fleetMaintenance)}
                                </div>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">Service / repair</span>
                            </div>

                            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                                <span className="text-xs text-slate-500 dark:text-slate-400">Standby reserve</span>
                                <div className="text-lg font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5">
                                    {number(fleetStandby)}
                                </div>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">Ready to deploy</span>
                            </div>

                            <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                                <span className="text-xs text-slate-500 dark:text-slate-400">Service due</span>
                                <div className={`text-lg font-semibold tabular-nums mt-0.5 ${
                                    fleetServiceDue > 0
                                        ? 'text-rose-700 dark:text-rose-400'
                                        : 'text-slate-900 dark:text-white'
                                }`}>
                                    {number(fleetServiceDue)}
                                </div>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">&le; 25 hrs remaining</span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                            Total machinery:{' '}
                            <strong className="font-medium text-slate-900 dark:text-white tabular-nums">
                                {number(fleetTotal)}
                            </strong>
                        </span>
                        <Link
                            href="/inventory/equipment?action=register"
                            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                        >
                            + Register equipment
                        </Link>
                    </div>
                </Card>
            </div>
        </div>
    );
}
