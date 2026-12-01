import { Clock, HardHat, Info, Plus, Receipt, ShieldCheck } from 'lucide-react';
import Button from '@/Components/ui/Button';
import Card from '@/Components/ui/Card';

export default function MusterRollExplainer({ setShowMusterExplainer, showMusterExplainer }) {
    return (
        <Card
            title="Site casual labor wage disbursements"
            description="Casual labor wage calculations and cash disbursements for day artisans, computed from field-verified daily labor attendance."
        >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <HardHat className="w-4 h-4 text-slate-400 shrink-0" />
                    <button
                        type="button"
                        onClick={() => setShowMusterExplainer(!showMusterExplainer)}
                        className="inline-flex items-center gap-1 font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                        <Info className="w-3.5 h-3.5" />
                        <span>{showMusterExplainer ? 'Hide workflow details' : 'How does this work?'}</span>
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button href="/labor/muster-rolls" variant="secondary">
                        All payout logs
                    </Button>
                    <Button href="/labor/muster-rolls/create" icon={Plus}>
                        Create wage roll
                    </Button>
                </div>
            </div>

            {showMusterExplainer && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                            <Clock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                            <span>1. Field attendance verification</span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                            Site supervisors log daily attendance and overtime on site. Finance fetches verified headcounts to calculate and disburse wages.
                        </p>
                    </div>

                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                            <Receipt className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                            <span>2. Automated wage formulas</span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                            Auto-calculates (Daily Base Rate + Overtime @ 1.5× rate − Deductions) with worker verification.
                        </p>
                    </div>

                    <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800">
                        <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 mb-1">
                            <ShieldCheck className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                            <span>3. Automatic expense voucher</span>
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                            When paid, the ERP auto-generates an approved Project Expense Voucher under category Labor without double-entry.
                        </p>
                    </div>
                </div>
            )}
        </Card>
    );
}
