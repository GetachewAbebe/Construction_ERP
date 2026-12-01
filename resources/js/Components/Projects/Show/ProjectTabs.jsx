import { Briefcase, Compass, Layers, Receipt } from 'lucide-react';

export default function ProjectTabs({ activeTab, documents, expenses, milestones, setActiveTab }) {
    return (
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800">
            <button
                type="button"
                onClick={() => setActiveTab('wbs')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'wbs'
                        ? 'border-blue-900 text-blue-900 dark:border-blue-400 dark:text-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
                <Layers className="w-4 h-4" />
                <span>Work Breakdown Structure (WBS)</span>
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {milestones.length}
                </span>
            </button>

            <button
                type="button"
                onClick={() => setActiveTab('expenses')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'expenses'
                        ? 'border-blue-900 text-blue-900 dark:border-blue-400 dark:text-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
                <Receipt className="w-4 h-4" />
                <span>Expenditure Ledger</span>
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {expenses.length}
                </span>
            </button>

            <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'overview'
                        ? 'border-blue-900 text-blue-900 dark:border-blue-400 dark:text-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
                <Briefcase className="w-4 h-4" />
                <span>Project Parameters & Budget</span>
            </button>

            <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'documents'
                        ? 'border-blue-900 text-blue-900 dark:border-blue-400 dark:text-blue-400'
                        : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
                <Compass className="w-4 h-4" />
                <span>Blueprints & Documents (EDMS)</span>
                <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {documents.length}
                </span>
            </button>
        </div>
    );
}
