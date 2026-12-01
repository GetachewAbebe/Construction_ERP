<?php

declare(strict_types=1);

use App\Http\Controllers\Admin\AssetClassificationController;
use App\Http\Controllers\Dashboards\InventoryDashboardController;
use App\Http\Controllers\Inventory\GoodsReceivingNoteController;
use App\Http\Controllers\Inventory\InventoryItemController;
use App\Http\Controllers\Inventory\InventoryLoanController;
use App\Http\Controllers\Inventory\InventoryLogController;
use App\Http\Controllers\Inventory\InventoryValuationController;
use App\Http\Controllers\Inventory\MaterialIssueController;
use App\Http\Controllers\Inventory\PurchaseOrderController;
use App\Http\Controllers\Inventory\PurchaseRequisitionController;
use App\Http\Controllers\Inventory\VendorController;
use App\Http\Controllers\Inventory\WarehouseController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\Operations\EquipmentController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

/**
 * --------------------------------------------------------------------------
 * INVENTORY AREA
 * Roles: "Administrator" OR "InventoryManager"
 * --------------------------------------------------------------------------
 */
Route::middleware([
    'auth',
    'role:Administrator,InventoryManager',
    'prevent-back-history',
])->group(function () {

    Route::get('/inventory', InventoryDashboardController::class)->name('inventory.dashboard');
    Route::redirect('/inventory/dashboard', '/inventory');
    Route::get('/inventory/notifications', [NotificationController::class, 'index'])->name('inventory.notifications');

    // Professional Identity Management
    Route::get('/inventory/profile', [ProfileController::class, 'show'])->name('inventory.profile.show');
    Route::get('/inventory/profile/update', [ProfileController::class, 'edit'])->name('inventory.profile.edit');
    Route::put('/inventory/profile/update', [ProfileController::class, 'update'])->name('inventory.profile.update');

    Route::prefix('inventory')->name('inventory.')->group(function () {
        /**
         * ITEMS
         */
        Route::get('/items', [InventoryItemController::class, 'index'])->name('items.index');
        Route::get('/items/create', [InventoryItemController::class, 'create'])->name('items.create');
        Route::post('/items', [InventoryItemController::class, 'store'])->name('items.store');
        Route::get('/items/{item}/edit', [InventoryItemController::class, 'edit'])->name('items.edit');
        Route::put('/items/{item}', [InventoryItemController::class, 'update'])->name('items.update');
        Route::delete('/items/{item}', [InventoryItemController::class, 'destroy'])->name('items.destroy');

        /**
         * PROCUREMENT & SUPPLY CHAIN
         */
        // Purchase Requisitions
        Route::resource('requisitions', PurchaseRequisitionController::class)->except(['edit', 'update']);
        Route::post('/requisitions/{requisition}/approve', [PurchaseRequisitionController::class, 'approve'])->name('requisitions.approve');
        Route::post('/requisitions/{requisition}/reject', [PurchaseRequisitionController::class, 'reject'])->name('requisitions.reject');

        // Purchase Orders
        Route::resource('purchase-orders', PurchaseOrderController::class)->except(['edit', 'update', 'destroy']);
        Route::post('/purchase-orders/{purchaseOrder}/cancel', [PurchaseOrderController::class, 'cancel'])->name('purchase-orders.cancel');
        Route::post('/purchase-orders/{purchaseOrder}/approve', [PurchaseOrderController::class, 'approve'])->name('purchase-orders.approve');
        Route::post('/purchase-orders/{purchaseOrder}/reject', [PurchaseOrderController::class, 'reject'])->name('purchase-orders.reject');

        // Goods Receiving Notes (Store Receiving Voucher)
        Route::resource('goods-receiving', GoodsReceivingNoteController::class)->except(['edit', 'update', 'destroy']);

        /**
         * VENDORS
         */
        Route::resource('vendors', VendorController::class);

        // Warehouses, transfers, store issues to projects, valuation
        Route::get('/warehouses', [WarehouseController::class, 'index'])->name('warehouses.index');
        Route::post('/warehouses', [WarehouseController::class, 'store'])->name('warehouses.store');
        Route::put('/warehouses/{warehouse}', [WarehouseController::class, 'update'])->name('warehouses.update');
        Route::get('/warehouses/{warehouse}/stock', [WarehouseController::class, 'stock'])->name('warehouses.stock');
        Route::post('/transfers', [WarehouseController::class, 'transfer'])->name('transfers.store');
        Route::get('/issues', [MaterialIssueController::class, 'index'])->name('issues.index');
        Route::get('/issues/create', [MaterialIssueController::class, 'create'])->name('issues.create');
        Route::post('/issues', [MaterialIssueController::class, 'store'])->name('issues.store');
        Route::get('/issues/{issue}', [MaterialIssueController::class, 'show'])->name('issues.show');
        Route::post('/issues/{issue}/returns', [MaterialIssueController::class, 'storeReturn'])->name('issues.returns.store');
        Route::get('/valuation', InventoryValuationController::class)->name('valuation');

        // Inventory Audit Trail (Logs)
        Route::get('/logs', [InventoryLogController::class, 'index'])
            ->name('logs.index');

        /**
         * LOANS (lending items to employees)
         */
        Route::get('/loans', [InventoryLoanController::class, 'index'])->name('loans.index');
        Route::get('/loans/export', [InventoryLoanController::class, 'exportCsv'])->name('loans.export');
        Route::get('/loans/create', [InventoryLoanController::class, 'create'])->name('loans.create');
        Route::post('/loans', [InventoryLoanController::class, 'store'])->name('loans.store');
        Route::get('/loans/{loan}', [InventoryLoanController::class, 'show'])->name('loans.show');
        Route::get('/loans/{loan}/edit', [InventoryLoanController::class, 'edit'])->name('loans.edit');
        Route::put('/loans/{loan}', [InventoryLoanController::class, 'update'])->name('loans.update');
        Route::delete('/loans/{loan}', [InventoryLoanController::class, 'destroy'])->name('loans.destroy');

        /**
         * EQUIPMENT & HEAVY MACHINERY FLEET (Asset Inventory)
         */
        Route::get('/equipment', [EquipmentController::class, 'index'])->name('equipment.index');
        Route::get('/equipment/export', [EquipmentController::class, 'exportCsv'])->name('equipment.export');
        Route::post('/equipment', [EquipmentController::class, 'store'])->name('equipment.store');
        Route::put('/equipment/{equipment}', [EquipmentController::class, 'update'])->name('equipment.update');
        Route::delete('/equipment/{equipment}', [EquipmentController::class, 'destroy'])->name('equipment.destroy');
        Route::post('/equipment/{equipment}/logs', [EquipmentController::class, 'storeLog'])->name('equipment.logs.store');

        Route::post(
            '/loans/{loan}/mark-returned',
            [InventoryLoanController::class, 'markReturned']
        )->name('loans.mark-returned');

        Route::resource('asset-classifications', AssetClassificationController::class)
            ->except(['show'])
            ->names([
                'index' => 'asset-classifications.index',
                'create' => 'asset-classifications.create',
                'store' => 'asset-classifications.store',
                'edit' => 'asset-classifications.edit',
                'update' => 'asset-classifications.update',
                'destroy' => 'asset-classifications.destroy',
            ]);
    });
});
