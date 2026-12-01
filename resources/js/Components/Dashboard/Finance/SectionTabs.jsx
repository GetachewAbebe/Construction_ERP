import { BarChart3, Briefcase, Building2, CreditCard, FileText, Users } from 'lucide-react';
import { formatShortCurrency } from '@/Components/Dashboard/Finance/helpers';

export default function SectionTabs({ activeTab, outstandingReceivables, pendingSubcontractorCount, setActiveTab }) {
    return (
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
            <button
                onClick={() => setActiveTab('overview')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'overview'
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
                <BarChart3 className="w-4 h-4" />
                <span>Treasury Overview</span>
            </button>

            <button
                onClick={() => setActiveTab('billing')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'billing'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
                <FileText className="w-4 h-4" />
                <span>FIDIC Client Billing &amp; IPCs</span>
                {outstandingReceivables > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-indigo-200 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 text-[10px] font-mono">
                        {formatShortCurrency(outstandingReceivables)}
                    </span>
                )}
            </button>

            <button
                onClick={() => setActiveTab('labor')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'labor'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
                <Users className="w-4 h-4" />
                <span>Workforce &amp; Daily Wages</span>
            </button>

            <button
                onClick={() => setActiveTab('subcontracts')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'subcontracts'
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
                <Briefcase className="w-4 h-4" />
                <span>Trade Subcontracts</span>
                {pendingSubcontractorCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-teal-200 dark:bg-teal-900 text-teal-800 dark:text-teal-200 text-[10px] font-mono">
                        {pendingSubcontractorCount}
                    </span>
                )}
            </button>

            <button
                onClick={() => setActiveTab('projects')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'projects'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
                <Building2 className="w-4 h-4" />
                <span>Project Margin Ledger</span>
            </button>

            <button
                onClick={() => setActiveTab('vouchers')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'vouchers'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
            >
                <CreditCard className="w-4 h-4" />
                <span>Voucher Audit Trail</span>
            </button>
        </div>
    );
}
