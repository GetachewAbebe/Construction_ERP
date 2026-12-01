import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Plus, Undo2 } from 'lucide-react';
import LedgerShell, { money, inputClass, buttonClass, cardClass, ProjectSelect } from '@/Components/Ledger/LedgerShell';

const SOURCE_LABEL = {
    'App\\Models\\Expense': 'Expense',
    'App\\Models\\GoodsReceivingNote': 'Goods receipt',
    'App\\Models\\ClientPaymentCertificate': 'Client IPC',
    'App\\Models\\ClientPaymentReceipt': 'Client receipt',
    'App\\Models\\SubcontractorCertificate': 'Subcontractor cert.',
    'App\\Models\\JournalEntry': 'Reversal',
};

function ReverseButton({ entry }) {
    const reverse = () => {
        const reason = window.prompt(`Reason for reversing ${entry.entry_no}?`);
        if (!reason) return;
        router.post(`/finance/ledger/journal/${entry.id}/reverse`, { reason }, { preserveScroll: true });
    };

    return (
        <button type="button" onClick={reverse} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
            <Undo2 className="w-3 h-3" /> Reverse
        </button>
    );
}

export default function Journal({ entries, filters, accounts, projects }) {
    const [form, setForm] = useState({
        q: filters.q ?? '',
        from: filters.from ?? '',
        to: filters.to ?? '',
        account_id: filters.account_id ?? '',
        project_id: filters.project_id ?? '',
    });
    const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

    const apply = (e) => {
        e.preventDefault();
        const params = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''));
        router.get('/finance/ledger/journal', params, { preserveState: true });
    };

    return (
        <LedgerShell
            title="Journal"
            subtitle="Every posted entry. Entries cannot be edited or deleted; correct mistakes with a reversal."
            actions={
                <Link href="/finance/ledger/journal/create" className={buttonClass}>
                    <Plus className="w-4 h-4" /> Manual journal entry
                </Link>
            }
        >
            <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                <input type="search" placeholder="Entry no. or description" value={form.q} onChange={(e) => set('q')(e.target.value)} className={`${inputClass} w-56`} />
                <input type="date" value={form.from} onChange={(e) => set('from')(e.target.value)} className={inputClass} aria-label="From date" />
                <input type="date" value={form.to} onChange={(e) => set('to')(e.target.value)} className={inputClass} aria-label="To date" />
                <select value={form.account_id} onChange={(e) => set('account_id')(e.target.value)} className={inputClass} aria-label="Account">
                    <option value="">All accounts</option>
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}
                </select>
                <ProjectSelect projects={projects} value={form.project_id} onChange={set('project_id')} />
                <button type="submit" className={buttonClass}>Filter</button>
            </form>

            <div className="space-y-3">
                {entries.data.length === 0 && (
                    <div className={`${cardClass} py-10 text-center text-xs text-slate-500`}>No journal entries match these filters.</div>
                )}
                {entries.data.map((entry) => (
                    <div key={entry.id} className={`${cardClass} overflow-hidden`}>
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-800/60">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                                <span className="font-mono font-black text-slate-900 dark:text-white">{entry.entry_no}</span>
                                <span className="text-slate-500">{entry.entry_date?.slice(0, 10)}</span>
                                <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-semibold">
                                    {entry.event === 'manual' ? 'Manual' : SOURCE_LABEL[entry.source_type] ?? entry.event}
                                </span>
                                {entry.project && <span className="text-slate-500">{entry.project.name}</span>}
                                {entry.reversed_by && (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-semibold">
                                        Reversed by {entry.reversed_by.entry_no}
                                    </span>
                                )}
                            </div>
                            {!entry.reversed_by && !entry.reversal_of_id && <ReverseButton entry={entry} />}
                        </div>
                        <div className="px-4 pt-2 text-xs text-slate-700 dark:text-slate-300">{entry.description}</div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-xs text-slate-800 dark:text-slate-200">
                                <tbody>
                                    {entry.lines.map((line) => (
                                        <tr key={line.id}>
                                            <td className={`py-1.5 px-4 ${Number(line.credit) > 0 ? 'pl-10' : ''}`}>
                                                <span className="font-mono">{line.account.code}</span> {line.account.name}
                                                {line.memo && <span className="text-slate-500"> · {line.memo}</span>}
                                            </td>
                                            <td className="py-1.5 px-4 text-right font-mono tabular-nums w-36">{Number(line.debit) > 0 ? money(line.debit) : ''}</td>
                                            <td className="py-1.5 px-4 text-right font-mono tabular-nums w-36">{Number(line.credit) > 0 ? money(line.credit) : ''}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="px-4 pb-2 text-[11px] text-slate-500">
                            Posted by {entry.poster ? `${entry.poster.first_name ?? ''} ${entry.poster.last_name ?? ''}`.trim() : 'system'}
                        </div>
                    </div>
                ))}
            </div>

            {entries.links && entries.links.length > 3 && (
                <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Showing {entries.from || 0} to {entries.to || 0} of {entries.total} entries</span>
                    <div className="flex gap-1">
                        {entries.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3 py-1 rounded-lg font-semibold ${
                                    link.active ? 'bg-indigo-600 text-white' : link.url ? 'border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800' : 'text-slate-400 cursor-not-allowed'
                                }`}
                            />
                        ))}
                    </div>
                </div>
            )}
        </LedgerShell>
    );
}
