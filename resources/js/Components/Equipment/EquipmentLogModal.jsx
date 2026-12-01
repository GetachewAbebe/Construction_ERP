import { X } from 'lucide-react';

export default function EquipmentLogModal({ handleLogSubmit, logForm, selectedEquipmentForLog, setShowLogModal }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-sm">
                        Log Maintenance / Service
                    </h3>
                    <p className="text-[11px] text-slate-400">
                        {selectedEquipmentForLog.name}
                    </p>
                </div>
                <button
                    onClick={() => setShowLogModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={handleLogSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Event Type
                    </label>
                    <select
                        value={logForm.data.log_type}
                        onChange={(e) => logForm.setData('log_type', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    >
                        <option value="service">Periodic Service & Oil Change</option>
                        <option value="repair">Mechanical Repair</option>
                        <option value="fuel">Fuel Fill-up</option>
                        <option value="hours_update">Operating Hours Telemetry</option>
                        <option value="breakdown">Site Breakdown Notice</option>
                    </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Current Hours
                        </label>
                        <input
                            type="number"
                            step="0.1"
                            value={logForm.data.hours_at_log}
                            onChange={(e) => logForm.setData('hours_at_log', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-mono"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Cost (ETB)
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            value={logForm.data.cost}
                            onChange={(e) => logForm.setData('cost', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-mono"
                        />
                    </div>
                </div>

                {logForm.data.log_type === 'fuel' && (
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Fuel Quantity Added (Liters) <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="number"
                            step="0.1"
                            min="0"
                            required
                            value={logForm.data.fuel_liters}
                            onChange={(e) => logForm.setData('fuel_liters', e.target.value)}
                            placeholder="e.g. 150.0"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-mono"
                        />
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Description & Replaced Parts
                    </label>
                    <textarea
                        rows={3}
                        required
                        value={logForm.data.description}
                        onChange={(e) => logForm.setData('description', e.target.value)}
                        placeholder="Oil filter replacement, hydraulic hose repair, fuel litres..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    />
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setShowLogModal(false)}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={logForm.processing}
                        className="px-5 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs cursor-pointer"
                    >
                        Save Log
                    </button>
                </div>
            </form>
        </div>
    );
}
