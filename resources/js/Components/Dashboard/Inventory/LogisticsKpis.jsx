import { AlertTriangle, Package, Repeat, Truck, XCircle } from 'lucide-react';
import { Link } from '@inertiajs/react';

export default function LogisticsKpis({
    fleetHealthPct,
    fleetOperational,
    fleetTotal,
    healthPercentage,
    lowStockCount,
    openLoanCount,
    totalItems,
    zeroStockCount,
}) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 sm:gap-4">
            {/* 1. Total Items */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Catalog SKUs
                        </span>
                        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-mono mt-1">
                            {totalItems}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                        <Package className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Catalog Health</span>
                    <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">
                        {healthPercentage}% Stable
                    </span>
                </div>
            </div>

            {/* 2. Low Stock Alerts */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Low Stock (&le; 5)
                        </span>
                        <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 font-mono mt-1">
                            {lowStockCount}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                        <AlertTriangle className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Near Buffer</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">Reorder Soon</span>
                </div>
            </div>

            {/* 3. Depleted Stockouts */}
            <div className={`rounded-2xl sm:rounded-3xl border p-5 shadow-xs flex flex-col justify-between transition-colors ${
                zeroStockCount > 0
                    ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20'
                    : 'border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900'
            }`}>
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Stockouts (0 Qty)
                        </span>
                        <div className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 font-mono mt-1">
                            {zeroStockCount}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 shrink-0">
                        <XCircle className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Urgency Level</span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">Restock Priority</span>
                </div>
            </div>

            {/* 4. Active Loans & Gate Passes */}
            <div className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Active Gate Passes
                        </span>
                        <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 font-mono mt-1">
                            {openLoanCount}
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 shrink-0">
                        <Repeat className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Field Loans</span>
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">Deployed</span>
                </div>
            </div>

            {/* 5. Machinery Fleet Status */}
            <Link
                href="/inventory/equipment"
                className="rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between hover:border-orange-300 dark:hover:border-orange-700 transition-colors group cursor-pointer"
            >
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-orange-600 dark:group-hover:text-orange-400">
                            Heavy Plant Fleet
                        </span>
                        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-mono mt-1">
                            {fleetTotal} Units
                        </div>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-orange-50 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 shrink-0 group-hover:scale-105 transition-transform">
                        <Truck className="w-5 h-5" />
                    </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">{fleetOperational} Operational</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                        {fleetHealthPct}% Health
                    </span>
                </div>
            </Link>
        </div>
    );
}
