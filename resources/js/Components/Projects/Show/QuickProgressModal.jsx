import { Sliders, XCircle } from 'lucide-react';

export default function QuickProgressModal({
    handleSaveQuickProgress,
    quickProgressMilestone,
    quickProgressValue,
    setQuickProgressMilestone,
    setQuickProgressValue,
}) {
    return (
        <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-blue-900 dark:text-blue-400" />
                    Adjust Progress
                </h3>
                <button
                    type="button"
                    onClick={() => setQuickProgressMilestone(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                    <XCircle className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={handleSaveQuickProgress} className="p-5 space-y-4">
                <div>
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                        {quickProgressMilestone.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                        Slide to update physical completion percentage:
                    </div>
                </div>

                <div className="text-center py-2">
                    <span className="text-3xl font-black text-blue-900 dark:text-blue-400 font-mono">
                        {quickProgressValue}%
                    </span>
                </div>

                <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={quickProgressValue}
                    onChange={(e) => setQuickProgressValue(Number(e.target.value))}
                    className="w-full accent-blue-900 cursor-pointer"
                />

                <div className="flex items-center justify-between gap-2">
                    {[0, 25, 50, 75, 100].map((val) => (
                        <button
                            key={val}
                            type="button"
                            onClick={() => setQuickProgressValue(val)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                                quickProgressValue === val
                                    ? 'bg-blue-900 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                            }`}
                        >
                            {val}%
                        </button>
                    ))}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={() => setQuickProgressMilestone(null)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="px-4 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-sm cursor-pointer"
                    >
                        Save Progress
                    </button>
                </div>
            </form>
        </div>
    );
}
