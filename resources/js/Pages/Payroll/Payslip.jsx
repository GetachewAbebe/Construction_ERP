import { Link } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, cardClass } from '@/Components/Ledger/LedgerShell';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function Row({ label, value, strong = false, negative = false }) {
    return (
        <div className={`flex justify-between py-1 ${strong ? 'font-black border-t border-slate-300 dark:border-slate-600 mt-1 pt-2' : ''}`}>
            <span>{label}</span>
            <span className="font-mono tabular-nums">{negative && Number(value) > 0 ? '−' : ''}{money(value)}</span>
        </div>
    );
}

export default function Payslip({ run, line }) {
    return (
        <AuthenticatedLayout title={`Payslip · ${line.employee_name}`} header="Human Resources">
            <div className="max-w-3xl mx-auto space-y-4">
                <div className="flex items-center justify-between print:hidden">
                    <Link href={`/payroll/${run.id}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"><ArrowLeft className="w-3.5 h-3.5" /> {run.run_no}</Link>
                    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold"><Printer className="w-4 h-4" /> Print payslip</button>
                </div>

                <div className={`${cardClass} p-6 space-y-5 text-xs text-slate-800 dark:text-slate-200 print:border-none`}>
                    <div className="flex justify-between items-start border-b-2 border-blue-900 pb-3">
                        <div>
                            <h2 className="text-lg font-black text-blue-900 dark:text-blue-300">NATANEM ENGINEERING</h2>
                            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">Payslip · {MONTHS[run.period_month - 1]} {run.period_year}</p>
                        </div>
                        <div className="text-right font-mono text-slate-500">{run.run_no}{run.status === 'draft' && <div className="text-amber-600 font-bold">DRAFT</div>}</div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                        <div><span className="text-slate-500">Employee:</span> <strong>{line.employee_name}</strong></div>
                        <div><span className="text-slate-500">Position:</span> {line.position ?? '—'}</div>
                        <div><span className="text-slate-500">Department:</span> {line.department ?? '—'}</div>
                        <div><span className="text-slate-500">TIN:</span> {line.tin_number ?? '—'}</div>
                        <div><span className="text-slate-500">Pension no.:</span> {line.pension_number ?? '—'}</div>
                        <div><span className="text-slate-500">Bank:</span> {[line.bank_name, line.bank_account].filter(Boolean).join(' · ') || '—'}</div>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2">
                        <div>
                            <h3 className="font-black uppercase tracking-wider text-[11px] text-slate-500 mb-1">Earnings</h3>
                            <Row label="Basic salary" value={line.basic_salary} />
                            {Number(line.absence_deduction) > 0 && <Row label={`Absence (${Number(line.absent_days)} days)`} value={line.absence_deduction} negative />}
                            <Row label="Taxable allowances" value={line.taxable_allowances} />
                            <Row label="Non-taxable allowances" value={line.non_taxable_allowances} />
                            <Row label="Overtime" value={line.overtime} />
                            <Row label="Gross pay" value={line.gross_pay} strong />
                        </div>
                        <div>
                            <h3 className="font-black uppercase tracking-wider text-[11px] text-slate-500 mb-1">Deductions</h3>
                            <Row label={`Income tax (on ${money(line.taxable_income)})`} value={line.income_tax} />
                            <Row label="Pension (employee 7%)" value={line.employee_pension} />
                            <Row label={line.other_deductions_note ? `Other: ${line.other_deductions_note}` : 'Other deductions'} value={line.other_deductions} />
                            <Row label="Total deductions" value={Number(line.income_tax) + Number(line.employee_pension) + Number(line.other_deductions)} strong />
                        </div>
                    </div>

                    <div className="flex justify-between items-center rounded-xl bg-blue-50 dark:bg-blue-950/30 px-4 py-3">
                        <span className="font-black uppercase tracking-wider">Net pay</span>
                        <span className="text-xl font-black font-mono">ETB {money(line.net_pay)}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Employer pension contribution (11%, not deducted from pay): ETB {money(line.employer_pension)}</p>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
