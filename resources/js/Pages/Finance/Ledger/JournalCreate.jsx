import { useForm } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import LedgerShell, { money, inputClass, buttonClass, cardClass, ProjectSelect } from '@/Components/Ledger/LedgerShell';

const emptyLine = () => ({ ledger_account_id: '', debit: '', credit: '', memo: '' });
const cents = (v) => Math.round(Number(v || 0) * 100);

export default function JournalCreate({ accounts, projects }) {
    const { data, setData, post, processing, errors } = useForm({
        entry_date: new Date().toISOString().slice(0, 10),
        description: '',
        project_id: '',
        lines: [emptyLine(), emptyLine()],
    });

    const setLine = (i, key, value) => {
        const lines = data.lines.map((l, idx) => {
            if (idx !== i) return l;
            const next = { ...l, [key]: value };
            // A line is either a debit or a credit.
            if (key === 'debit' && value !== '') next.credit = '';
            if (key === 'credit' && value !== '') next.debit = '';
            return next;
        });
        setData('lines', lines);
    };

    const totalDebit = data.lines.reduce((s, l) => s + cents(l.debit), 0);
    const totalCredit = data.lines.reduce((s, l) => s + cents(l.credit), 0);
    const balanced = totalDebit > 0 && totalDebit === totalCredit;

    const submit = (e) => {
        e.preventDefault();
        post('/finance/ledger/journal');
    };

    const lineErrors = Object.entries(errors).filter(([k]) => k.startsWith('lines'));

    return (
        <LedgerShell title="Manual Journal Entry" subtitle="For opening balances, accruals and adjustments. Debits must equal credits.">
            <form onSubmit={submit} className="space-y-5">
                <div className={`${cardClass} p-4 grid gap-4 sm:grid-cols-3`}>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        <span className="block mb-1">Entry date</span>
                        <input type="date" required value={data.entry_date} onChange={(e) => setData('entry_date', e.target.value)} className={`${inputClass} w-full`} />
                        {errors.entry_date && <span className="block mt-1 text-rose-500 font-normal">{errors.entry_date}</span>}
                    </label>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200 sm:col-span-2">
                        <span className="block mb-1">Description</span>
                        <input type="text" required maxLength={500} value={data.description} onChange={(e) => setData('description', e.target.value)} className={`${inputClass} w-full`} placeholder="e.g. Opening balance - CBE current account" />
                        {errors.description && <span className="block mt-1 text-rose-500 font-normal">{errors.description}</span>}
                    </label>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        <span className="block mb-1">Project (optional)</span>
                        <ProjectSelect projects={projects} value={data.project_id} onChange={(v) => setData('project_id', v)} />
                    </label>
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-sm">
                        <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                            <tr>
                                <th className="text-left py-2 px-3 font-medium">Account</th>
                                <th className="text-left py-2 px-3 font-medium">Memo</th>
                                <th className="text-right py-2 px-3 w-36 font-medium">Debit</th>
                                <th className="text-right py-2 px-3 w-36 font-medium">Credit</th>
                                <th className="w-10" />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {data.lines.map((line, i) => (
                                <tr key={i}>
                                    <td className="py-2 px-3">
                                        <select required value={line.ledger_account_id} onChange={(e) => setLine(i, 'ledger_account_id', e.target.value)} className={`${inputClass} w-full min-w-48`}>
                                            <option value="">Select account</option>
                                            {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
                                        </select>
                                    </td>
                                    <td className="py-2 px-3">
                                        <input type="text" value={line.memo} onChange={(e) => setLine(i, 'memo', e.target.value)} className={`${inputClass} w-full min-w-32`} />
                                    </td>
                                    <td className="py-2 px-3">
                                        <input type="number" min="0" step="0.01" value={line.debit} onChange={(e) => setLine(i, 'debit', e.target.value)} className={`${inputClass} w-full text-right font-mono`} />
                                    </td>
                                    <td className="py-2 px-3">
                                        <input type="number" min="0" step="0.01" value={line.credit} onChange={(e) => setLine(i, 'credit', e.target.value)} className={`${inputClass} w-full text-right font-mono`} />
                                    </td>
                                    <td className="py-2 px-2">
                                        {data.lines.length > 2 && (
                                            <button type="button" aria-label="Remove line" onClick={() => setData('lines', data.lines.filter((_, idx) => idx !== i))} className="p-1.5 text-slate-400 hover:text-rose-500">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="font-semibold text-slate-900 dark:text-white border-t border-slate-200 dark:border-slate-700">
                            <tr>
                                <td className="py-3 px-3" colSpan={2}>
                                    <button type="button" onClick={() => setData('lines', [...data.lines, emptyLine()])} className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 font-bold">
                                        <Plus className="w-4 h-4" /> Add line
                                    </button>
                                </td>
                                <td className="py-3 px-3 text-right tabular-nums">{money(totalDebit / 100)}</td>
                                <td className="py-3 px-3 text-right tabular-nums">{money(totalCredit / 100)}</td>
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </div>

                {lineErrors.length > 0 && (
                    <ul className="text-xs text-rose-500 list-disc pl-5">{lineErrors.map(([k, msg]) => <li key={k}>{msg}</li>)}</ul>
                )}

                <div className="flex items-center justify-end gap-3">
                    <span className={`text-sm font-medium ${balanced ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {balanced ? 'Balanced' : `Difference ${money(Math.abs(totalDebit - totalCredit) / 100)}`}
                    </span>
                    <button type="submit" disabled={!balanced || processing} className={buttonClass}>Post entry</button>
                </div>
            </form>
        </LedgerShell>
    );
}
