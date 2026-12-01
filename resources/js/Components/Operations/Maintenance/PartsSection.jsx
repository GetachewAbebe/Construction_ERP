import { Package, Plus, Trash2 } from 'lucide-react';

export default function PartsSection({ data, handleAddPart, handlePartChange, handleRemovePart, stockParts }) {
    return (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Package className="w-4 h-4 text-emerald-600" />
                        Spare Parts, Filters & Lubricants Consumed
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Select from warehouse catalog to automatically deduct stock on job completion.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleAddPart}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Part / Fluid</span>
                </button>
            </div>

            {data.parts.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs">
                    No parts or lubricants added yet. Click <strong>"Add Part / Fluid"</strong> if materials are being consumed.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[700px]">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase font-semibold">
                            <tr>
                                <th className="py-2.5 px-3">Warehouse Stock Item / Part Name</th>
                                <th className="py-2.5 px-3">OEM Part #</th>
                                <th className="py-2.5 px-3">Quantity</th>
                                <th className="py-2.5 px-3">Unit</th>
                                <th className="py-2.5 px-3">Unit Price (ETB)</th>
                                <th className="py-2.5 px-3 text-right">Total (ETB)</th>
                                <th className="py-2.5 px-2 text-center"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                            {data.parts.map((part, index) => (
                                <tr key={index} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                                    <td className="py-2.5 px-3 w-72">
                                        <select
                                            value={part.inventory_item_id}
                                            onChange={(e) => handlePartChange(index, 'inventory_item_id', e.target.value)}
                                            className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs mb-1"
                                        >
                                            <option value="">Pick from Warehouse Stock...</option>
                                            {stockParts.map((sp) => (
                                                <option key={sp.id} value={sp.id}>
                                                    {sp.name} ({sp.quantity} in stock)
                                                </option>
                                            ))}
                                        </select>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Or custom part name..."
                                            value={part.part_name}
                                            onChange={(e) => handlePartChange(index, 'part_name', e.target.value)}
                                            className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="text"
                                            placeholder="OEM #"
                                            value={part.part_number}
                                            onChange={(e) => handlePartChange(index, 'part_number', e.target.value)}
                                            className="w-28 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0.01"
                                            required
                                            value={part.quantity}
                                            onChange={(e) => handlePartChange(index, 'quantity', e.target.value)}
                                            className="w-20 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="text"
                                            placeholder="pcs/liters"
                                            value={part.unit_of_measurement}
                                            onChange={(e) => handlePartChange(index, 'unit_of_measurement', e.target.value)}
                                            className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={part.unit_price}
                                            onChange={(e) => handlePartChange(index, 'unit_price', e.target.value)}
                                            className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                                        {Number(part.total_price).toLocaleString()} ETB
                                    </td>
                                    <td className="py-2.5 px-2 text-center">
                                        <button
                                            type="button"
                                            onClick={() => handleRemovePart(index)}
                                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
