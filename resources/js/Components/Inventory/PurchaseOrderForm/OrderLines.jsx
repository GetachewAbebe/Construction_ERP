import { Plus, Trash2 } from 'lucide-react';

export default function OrderLines({
    addItem,
    data,
    grandTotal,
    inventoryItems,
    removeItem,
    setData,
    subtotal,
    taxAmount,
    updateItem,
}) {
    return (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                        Purchase Order Items
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                        Specify agreed supplier unit rates for each required material.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-indigo-200 dark:border-indigo-800"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Material</span>
                </button>
            </div>

            <div className="space-y-3">
                {data.items.map((item, index) => {
                    const lineTotal = (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0);
                    return (
                        <div
                            key={index}
                            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 space-y-3"
                        >
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Item #{index + 1}
                                </span>
                                {data.items.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeItem(index)}
                                        className="text-rose-500 hover:text-rose-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Remove</span>
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                                {/* Link Existing Stock Item */}
                                <div className="sm:col-span-3">
                                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                        Link Warehouse SKU
                                    </label>
                                    <select
                                        value={item.inventory_item_id}
                                        onChange={(e) => updateItem(index, 'inventory_item_id', e.target.value)}
                                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                                    >
                                        <option value="">-- Custom Material --</option>
                                        {inventoryItems.map((inv) => (
                                            <option key={inv.id} value={inv.id}>
                                                {inv.name} ({inv.item_no})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Item Name */}
                                <div className="sm:col-span-3">
                                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                        Material Name / Spec <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={item.item_name}
                                        onChange={(e) => updateItem(index, 'item_name', e.target.value)}
                                        placeholder="e.g. Reinforcement Bar Ø16mm"
                                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                                    />
                                </div>

                                {/* Unit */}
                                <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                        Unit <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={item.unit_of_measurement}
                                        onChange={(e) => updateItem(index, 'unit_of_measurement', e.target.value)}
                                        placeholder="pcs, m3, tons..."
                                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                                    />
                                </div>

                                {/* Quantity */}
                                <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                        Quantity <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0.01"
                                        required
                                        value={item.quantity}
                                        onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold"
                                    />
                                </div>

                                {/* Unit Price */}
                                <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                                        Unit Price (ETB) <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        required
                                        value={item.unit_price}
                                        onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                                        placeholder="0.00"
                                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-bold text-right"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end pt-1">
                                <div className="text-right">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 mr-2">Line Total:</span>
                                    <span className="text-xs font-black text-slate-900 dark:text-white">
                                        {lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Financial Totals Card */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 max-w-sm ml-auto space-y-2 text-xs">
                <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                        {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </span>
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1">
                        VAT Rate (%):
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={data.tax_rate}
                            onChange={(e) => setData('tax_rate', e.target.value)}
                            className="w-14 px-1.5 py-0.5 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right"
                        />
                    </span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                        {taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </span>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex justify-between items-center">
                    <span className="text-sm font-extrabold text-indigo-900 dark:text-indigo-300 uppercase">
                        Total PO Value:
                    </span>
                    <span className="text-base font-black text-indigo-600 dark:text-indigo-400">
                        {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                    </span>
                </div>
            </div>
        </div>
    );
}
