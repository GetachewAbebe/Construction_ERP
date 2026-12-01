import { Truck } from 'lucide-react';

export default function EquipmentSection({
    data,
    equipmentList,
    errors,
    handleApplySchedule,
    handleEquipmentChange,
    schedules,
    selectedMachine,
    setData,
}) {
    return (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-500" />
                Machinery Selection & Service Type
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Heavy Machinery / Vehicle *
                    </label>
                    <select
                        required
                        value={data.equipment_id}
                        onChange={(e) => handleEquipmentChange(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    >
                        <option value="">Select Equipment</option>
                        {equipmentList.map((eq) => (
                            <option key={eq.id} value={eq.id}>
                                {eq.name} ({eq.plate_number || eq.type}) - {Number(eq.operating_hours).toFixed(0)}h
                            </option>
                        ))}
                    </select>
                    {errors.equipment_id && <p className="text-rose-500 text-[10px] mt-1">{errors.equipment_id}</p>}

                    {selectedMachine && (
                        <div className="mt-2 text-[11px] text-slate-500">
                            Status: <strong className="uppercase">{selectedMachine.status}</strong> • Next Service: <strong>{Number(selectedMachine.next_service_hours || 0).toFixed(0)}h</strong>
                        </div>
                    )}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Service Order Type *
                    </label>
                    <select
                        required
                        value={data.order_type}
                        onChange={(e) => setData('order_type', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    >
                        <option value="preventive">Preventive Service (Scheduled)</option>
                        <option value="breakdown">Breakdown Repair (Unscheduled)</option>
                        <option value="inspection">Safety / Fitness Inspection</option>
                        <option value="tire_tracks">Tires & Undercarriage Overhaul</option>
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Priority Level *
                    </label>
                    <select
                        required
                        value={data.priority}
                        onChange={(e) => setData('priority', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    >
                        <option value="routine">Routine</option>
                        <option value="urgent">Urgent</option>
                        <option value="critical_downtime">Critical Stoppage (Zero Production)</option>
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Hour Meter Reading *
                    </label>
                    <input
                        type="number"
                        step="0.1"
                        min="0"
                        required
                        value={data.operating_hours}
                        onChange={(e) => setData('operating_hours', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                    />
                    {errors.operating_hours && <p className="text-rose-500 text-[10px] mt-1">{errors.operating_hours}</p>}
                </div>
            </div>

            {/* Pre-defined preventive service package shortcuts */}
            {data.order_type === 'preventive' && schedules.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
                    <span className="text-[11px] font-semibold text-slate-500 block mb-2">
                        Quick Apply Standard Maintenance Package:
                    </span>
                    <div className="flex flex-wrap gap-2">
                        {schedules.map((s) => (
                            <button
                                type="button"
                                key={s.id}
                                onClick={() => handleApplySchedule(s)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-colors"
                            >
                                + {s.name} ({s.interval_hours}h)
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
