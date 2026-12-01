import { BarChart3, Briefcase, Building2, CreditCard, FileText, Users } from 'lucide-react';
import { number, shortMoney } from '@/lib/format';

export default function SectionTabs({ activeTab, outstandingReceivables, pendingSubcontractorCount, setActiveTab }) {
    const tabs = [
        { id: 'overview', label: 'Treasury overview', icon: BarChart3 },
        {
            id: 'billing',
            label: 'Client billing & IPCs',
            icon: FileText,
            badge: outstandingReceivables > 0 ? shortMoney(outstandingReceivables) : null,
        },
        { id: 'labor', label: 'Workforce & daily wages', icon: Users },
        {
            id: 'subcontracts',
            label: 'Trade subcontracts',
            icon: Briefcase,
            badge: pendingSubcontractorCount > 0 ? number(pendingSubcontractorCount) : null,
        },
        { id: 'projects', label: 'Project margin ledger', icon: Building2 },
        { id: 'vouchers', label: 'Voucher audit trail', icon: CreditCard },
    ];

    return (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2.5">
            {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;

                return (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isActive
                                ? 'bg-blue-700 text-white'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                        }`}
                    >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tab.label}</span>
                        {tab.badge && (
                            <span className={`px-1.5 py-0.5 rounded text-[11px] tabular-nums ${
                                isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}>
                                {tab.badge}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}
