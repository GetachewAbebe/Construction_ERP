import { Edit, XCircle } from 'lucide-react';

export default function EditMilestoneModal({
    editData,
    editProcessing,
    editingMilestone,
    handleUpdateMilestone,
    setEditData,
    setEditingMilestone,
}) {
    return (
        <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Edit className="w-4 h-4 text-blue-900 dark:text-blue-400" />
                    Edit Milestone ({editingMilestone.title})
                </h3>
                <button
                    type="button"
                    onClick={() => setEditingMilestone(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                    <XCircle className="w-5 h-5" />
                </button>
            </div>

            <form onSubmit={handleUpdateMilestone} className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            WBS Code
                        </label>
                        <input
                            type="text"
                            value={editData.wbs_code}
                            onChange={(e) => setEditData('wbs_code', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                        />
                    </div>
                    <div className="col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            Title <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={editData.title}
                            onChange={(e) => setEditData('title', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                        />
                    </div>
                </div>

                <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                        Phase Description
                    </label>
                    <textarea
                        rows="2"
                        value={editData.description}
                        onChange={(e) => setEditData('description', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            Start Date
                        </label>
                        <input
                            type="date"
                            value={editData.start_date}
                            onChange={(e) => setEditData('start_date', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            Target Deadline
                        </label>
                        <input
                            type="date"
                            value={editData.due_date}
                            onChange={(e) => setEditData('due_date', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                    <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            Weight (%)
                        </label>
                        <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={editData.weight_pct}
                            onChange={(e) => setEditData('weight_pct', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            Progress (%)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            value={editData.progress}
                            onChange={(e) => setEditData('progress', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                        />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase mb-1">
                            Status
                        </label>
                        <select
                            value={editData.status}
                            onChange={(e) => setEditData('status', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                        >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                            <option value="delayed">Delayed</option>
                        </select>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setEditingMilestone(null)}
                        className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={editProcessing}
                        className="px-4 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm cursor-pointer disabled:opacity-50"
                    >
                        {editProcessing ? 'Updating...' : 'Save Changes'}
                    </button>
                </div>
            </form>
        </div>
    );
}
