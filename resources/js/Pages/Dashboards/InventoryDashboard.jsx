import { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';


import ActiveLoans from '@/Components/Dashboard/Inventory/ActiveLoans';
import InventoryHero from '@/Components/Dashboard/Inventory/InventoryHero';
import LogisticsKpis from '@/Components/Dashboard/Inventory/LogisticsKpis';
import StockAlerts from '@/Components/Dashboard/Inventory/StockAlerts';
import StockAndFleet from '@/Components/Dashboard/Inventory/StockAndFleet';

export default function InventoryDashboard({
    totalItems = 0,
    stableItemsCount = 0,
    lowStockCount = 0,
    zeroStockCount = 0,
    openLoanCount = 0,
    healthPercentage = 0,
    topItems = [],
    recentAlerts = [],
    zeroStockItems = [],
    fleetTotal = 0,
    fleetOperational = 0,
    fleetMaintenance = 0,
    fleetStandby = 0,
    fleetServiceDue = 0,
    activeLoansList = [],
}) {
    const [itemSearch, setItemSearch] = useState('');

    const allAlertItems = [
        ...zeroStockItems.map(i => ({ ...i, isZero: true })),
        ...recentAlerts.map(i => ({ ...i, isZero: false })),
    ];

    const filteredAlerts = allAlertItems.filter(item =>
        (item.name || '').toLowerCase().includes(itemSearch.toLowerCase()) ||
        (item.category || '').toLowerCase().includes(itemSearch.toLowerCase())
    );

    const fleetHealthPct = fleetTotal > 0 ? Math.round((fleetOperational / fleetTotal) * 100) : 100;

    return (
        <AuthenticatedLayout title="Inventory">
            <div className="space-y-6">
                {/* HERO HEADER */}
                <InventoryHero />

                {/* 5 TOP LOGISTICS KPI METRICS */}
                <LogisticsKpis
                    fleetHealthPct={fleetHealthPct}
                    fleetOperational={fleetOperational}
                    fleetTotal={fleetTotal}
                    healthPercentage={healthPercentage}
                    lowStockCount={lowStockCount}
                    openLoanCount={openLoanCount}
                    totalItems={totalItems}
                    zeroStockCount={zeroStockCount}
                />

                {/* VISUAL ANALYTICS ROW: TOP STOCK LEVELS + FLEET TELEMETRY */}
                <StockAndFleet
                    fleetHealthPct={fleetHealthPct}
                    fleetMaintenance={fleetMaintenance}
                    fleetOperational={fleetOperational}
                    fleetServiceDue={fleetServiceDue}
                    fleetStandby={fleetStandby}
                    fleetTotal={fleetTotal}
                    healthPercentage={healthPercentage}
                    stableItemsCount={stableItemsCount}
                    topItems={topItems}
                />

                {/* CRITICAL STOCK REORDER ALERTS GRID */}
                {allAlertItems.length > 0 && (
                    <StockAlerts
                        allAlertItems={allAlertItems}
                        filteredAlerts={filteredAlerts}
                        itemSearch={itemSearch}
                        setItemSearch={setItemSearch}
                    />
                )}

                {/* ACTIVE SITE LOANS & GATE PASSES STREAM */}
                <ActiveLoans activeLoansList={activeLoansList} />
            </div>
        </AuthenticatedLayout>
    );
}
