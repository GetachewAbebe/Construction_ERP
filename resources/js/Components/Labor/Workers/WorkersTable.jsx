import { CheckCircle2, Edit3, Trash2, XCircle } from 'lucide-react';
import { handleDelete } from '@/Components/Labor/Workers/helpers';

export default function WorkersTable({ openEditModal, workerList }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                    <tr>
                        <th className="py-3 px-4">Worker ID</th>
                        <th className="py-3 px-4">Full Name</th>
                        <th className="py-3 px-4">Trade / Craft</th>
                        <th className="py-3 px-4">Daily Rate</th>
                        <th className="py-3 px-4">Assigned Project</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {workerList.length === 0 ? (
                        <tr>
                            <td colSpan="8" className="py-8 text-center text-slate-500 dark:text-slate-400">
                                No casual laborers found matching your search.
                            </td>
                        </tr>
                    ) : (
                        workerList.map((worker) => (
                            <tr key={worker.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                <td className="py-3 px-4 font-mono font-bold text-amber-600 dark:text-amber-400">
                                    {worker.worker_code}
                                </td>
                                <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                                    {worker.full_name}
                                    {worker.id_card_number && (
                                        <span className="block text-[10px] font-normal text-slate-400">
                                            ID: {worker.id_card_number}
                                        </span>
                                    )}
                                </td>
                                <td className="py-3 px-4">
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                        {worker.trade}
                                    </span>
                                </td>
                                <td className="py-3 px-4 font-extrabold text-slate-900 dark:text-white">
                                    {Number(worker.daily_wage_rate).toLocaleString()} ETB
                                    <span className="block text-[10px] font-normal text-slate-400">
                                        OT: {Number(worker.overtime_hourly_rate || 0).toLocaleString()} ETB/hr
                                    </span>
                                </td>
                                <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                    {worker.project?.name || <span className="text-slate-400 italic">Unassigned (Floating)</span>}
                                </td>
                                <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                                    {worker.phone || '-'}
                                </td>
                                <td className="py-3 px-4">
                                    {worker.is_active ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                            <CheckCircle2 className="w-2.5 h-2.5" /> Active
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                                            <XCircle className="w-2.5 h-2.5" /> Inactive
                                        </span>
                                    )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                    <div className="inline-flex items-center gap-1">
                                        <button
                                            onClick={() => openEditModal(worker)}
                                            className="p-1.5 text-slate-500 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                            title="Edit Worker"
                                        >
                                            <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(worker)}
                                            className="p-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                            title="Delete Worker"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}
