import StatTile from '@/Components/ui/StatTile';
import { number } from '@/lib/format';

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
    const alertTotal = Number(lowStockCount || 0) + Number(zeroStockCount || 0);

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatTile
                label="Catalog SKUs"
                value={number(totalItems)}
                note={`${healthPercentage}% catalog stability`}
                href="/inventory/items"
            />
            <StatTile
                label="Stock alerts"
                value={number(alertTotal)}
                note={`${number(lowStockCount)} low · ${number(zeroStockCount)} out of stock`}
                href="/inventory/items"
                negative={zeroStockCount > 0}
            />
            <StatTile
                label="Active gate passes"
                value={number(openLoanCount)}
                note="Deployed field loans"
                href="/inventory/loans"
            />
            <StatTile
                label="Heavy plant fleet"
                value={number(fleetTotal)}
                note={`${number(fleetOperational)} operational (${fleetHealthPct}% health)`}
                href="/inventory/equipment"
            />
        </div>
    );
}
