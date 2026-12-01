import { AlertTriangle, Edit, Fuel, MapPin, Trash2, Wrench } from 'lucide-react';

export default function MachineryList({ canRegister, handleDelete, machines, openEdit, openLog }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {machines.length === 0 ? (
                <div className="col-span-full py-12 text-center text-slate-400 text-xs bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    No heavy machinery units registered.
                </div>
            ) : (
                machines.map((eq) => {
                    const hours = Number(eq.operating_hours) || 0;
                    const nextService = Number(eq.next_service_hours) || (hours + 100);
                    const hoursLeft = Math.max(nextService - hours, 0);
                    const isServiceDue = eq.next_service_hours && (hours >= (nextService - 25));
                    const isOverdue = eq.next_service_hours && (hours >= nextService);

                    return (
                        <div key={eq.id} className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 shadow-xs flex flex-col justify-between space-y-4 ${
                            isOverdue
                                ? 'border-rose-400 dark:border-rose-800 ring-1 ring-rose-500/20'
                                : isServiceDue
                                ? 'border-orange-400 dark:border-orange-800 ring-1 ring-orange-500/20'
                                : 'border-slate-200 dark:border-slate-800'
                        }`}>
                            <div>
                                {isServiceDue && (
                                    <div className={`-mt-5 -mx-5 mb-4 px-4 py-1.5 text-[11px] font-bold rounded-t-2xl flex items-center justify-between ${
                                        isOverdue
                                            ? 'bg-rose-600 text-white'
                                            : 'bg-orange-500 text-slate-950'
                                    }`}>
                                        <span className="flex items-center gap-1.5">
                                            <AlertTriangle className="w-3.5 h-3.5" />
                                            <span>{isOverdue ? 'CRITICAL: OVERDUE FOR SERVICE' : 'PREVENTIVE SERVICE DUE'}</span>
                                        </span>
                                        <span className="font-mono text-[10px]">
                                            {isOverdue ? `${Math.abs(hours - nextService).toFixed(0)} hrs past due` : `${hoursLeft.toFixed(1)} hrs left`}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                                            {eq.name}
                                        </h3>
                                        <div className="text-[11px] text-slate-400 font-mono">
                                            {eq.type} · {eq.plate_number || 'Plate Unassigned'}
                                        </div>
                                    </div>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        eq.status === 'operational'
                                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900'
                                            : eq.status === 'maintenance'
                                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900'
                                            : eq.status === 'breakdown'
                                            ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900'
                                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                    }`}>
                                        {eq.status}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2 mt-4 text-xs">
                                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                                        <span className="text-[10px] text-slate-400 block font-semibold">Operating Hours</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-white">
                                            {hours.toFixed(1)} hrs
                                        </span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                                        <span className="text-[10px] text-slate-400 block font-semibold">Service Due In</span>
                                        <span className={`font-mono font-bold ${hoursLeft < 30 ? 'text-amber-600' : 'text-slate-900 dark:text-white'}`}>
                                            {hoursLeft.toFixed(1)} hrs
                                        </span>
                                    </div>
                                </div>

                                {eq.fuel_efficiency && (
                                    <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 flex items-center justify-between text-xs">
                                        <span className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700 dark:text-teal-300">
                                            <Fuel className="w-3.5 h-3.5" />
                                            <span>Fuel Burn Rate</span>
                                        </span>
                                        <span className="font-mono font-black text-teal-800 dark:text-teal-200 text-xs">
                                            {eq.fuel_efficiency} L/hr
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-3">
                                    <MapPin className="w-3 h-3 shrink-0" />
                                    <span>{eq.project ? eq.project.name : 'Unassigned to Site'}</span>
                                </div>
                            </div>

                            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                                <button
                                    onClick={() => openLog(eq)}
                                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-900 dark:text-blue-400 hover:underline cursor-pointer"
                                >
                                    <Wrench className="w-3.5 h-3.5" />
                                    <span>Record Service</span>
                                </button>

                                {canRegister && (
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => openEdit(eq)}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                                            title="Edit Machinery"
                                        >
                                            <Edit className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(eq.id, eq.name)}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                            title="Decommission"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
}
