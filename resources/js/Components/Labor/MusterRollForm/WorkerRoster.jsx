import { AlertCircle, Trash2, UserCheck, Users } from 'lucide-react';

export default function WorkerRoster({
    activeWorkers,
    data,
    errors,
    handleAddAllWorkers,
    handleAddWorker,
    handleItemChange,
    handleRemoveItem,
    setAllAttendance,
}) {
    return (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-600" />
                        Site Labor Attendance & Wage Roster ({data.items.length} Registered)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Set attendance for the day, review rates, log overtime hours, and record tasks.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Fast Fill All Active Workers */}
                    <button
                        type="button"
                        onClick={handleAddAllWorkers}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs transition-all cursor-pointer"
                    >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Add All Active Workers ({activeWorkers.length})</span>
                    </button>

                    {/* Dropdown to add specific worker */}
                    <select
                        onChange={(e) => {
                            handleAddWorker(e.target.value);
                            e.target.value = '';
                        }}
                        className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    >
                        <option value="">+ Add Individual Worker...</option>
                        {activeWorkers.map((w) => (
                            <option key={w.id} value={w.id}>
                                {w.worker_code} - {w.full_name} ({w.trade})
                            </option>
                        ))}
                    </select>

                    {/* Quick Attendance Mass Actions */}
                    {data.items.length > 0 && (
                        <div className="flex items-center gap-1 ml-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                            <span className="text-[10px] font-semibold text-slate-400">Set All:</span>
                            <button
                                type="button"
                                onClick={() => setAllAttendance('full_day')}
                                className="px-2 py-1 text-[10px] font-semibold rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 hover:bg-emerald-100 transition-colors"
                            >
                                Full Day
                            </button>
                            <button
                                type="button"
                                onClick={() => setAllAttendance('half_day')}
                                className="px-2 py-1 text-[10px] font-semibold rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 hover:bg-blue-100 transition-colors"
                            >
                                Half Day
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {errors.items && (
                <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errors.items}</span>
                </div>
            )}

            {/* Workers Attendance Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[850px]">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                        <tr>
                            <th className="py-2.5 px-3">#</th>
                            <th className="py-2.5 px-3">Worker & Trade</th>
                            <th className="py-2.5 px-3">Attendance</th>
                            <th className="py-2.5 px-3">Daily Rate (ETB)</th>
                            <th className="py-2.5 px-3">Overtime</th>
                            <th className="py-2.5 px-3">Deduction</th>
                            <th className="py-2.5 px-3 text-right">Net Wage</th>
                            <th className="py-2.5 px-3">Task Assigned</th>
                            <th className="py-2.5 px-2 text-center"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {data.items.length === 0 ? (
                            <tr>
                                <td colSpan="9" className="py-8 text-center text-slate-400">
                                    No workers added yet. Click <strong>"Add All Active Workers"</strong> or pick individual artisans from the dropdown.
                                </td>
                            </tr>
                        ) : (
                            data.items.map((item, index) => (
                                <tr key={item.casual_laborer_id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                                    <td className="py-2.5 px-3 font-mono text-slate-400">
                                        {index + 1}
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <div className="font-bold text-slate-900 dark:text-white">
                                            {item.full_name}
                                        </div>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                                                {item.worker_code}
                                            </span>
                                            <span className="text-[10px] text-slate-500">• {item.trade}</span>
                                        </div>
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <select
                                            value={item.attendance_status}
                                            onChange={(e) => handleItemChange(index, 'attendance_status', e.target.value)}
                                            className={`px-2 py-1 rounded-lg text-xs font-semibold border ${
                                                item.attendance_status === 'full_day'
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200'
                                                    : item.attendance_status === 'half_day'
                                                    ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200'
                                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300'
                                            }`}
                                        >
                                            <option value="full_day">Full Day (1.0)</option>
                                            <option value="half_day">Half Day (0.5)</option>
                                            <option value="absent">Absent (0.0)</option>
                                            <option value="overtime_only">OT Only (0.0)</option>
                                        </select>
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={item.daily_rate}
                                            onChange={(e) => handleItemChange(index, 'daily_rate', e.target.value)}
                                            className="w-24 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-900 dark:text-white"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <div className="flex items-center gap-1.5">
                                            <input
                                                type="number"
                                                step="0.5"
                                                min="0"
                                                placeholder="0 hrs"
                                                value={item.overtime_hours}
                                                onChange={(e) => handleItemChange(index, 'overtime_hours', e.target.value)}
                                                className="w-16 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-900 dark:text-white"
                                            />
                                            <span className="text-[10px] text-slate-400">hrs</span>
                                            {Number(item.overtime_amount) > 0 && (
                                                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                                                    +{Number(item.overtime_amount).toLocaleString()} ETB
                                                </span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="0.00"
                                            value={item.deduction_amount}
                                            onChange={(e) => handleItemChange(index, 'deduction_amount', e.target.value)}
                                            className="w-20 px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400"
                                        />
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                                        {Number(item.net_amount).toLocaleString()} ETB
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <input
                                            type="text"
                                            placeholder="e.g. Slab casting, steel"
                                            value={item.task_assigned}
                                            onChange={(e) => handleItemChange(index, 'task_assigned', e.target.value)}
                                            className="w-full px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white"
                                        />
                                    </td>
                                    <td className="py-2.5 px-2 text-center">
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveItem(index)}
                                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                                            title="Remove worker"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
