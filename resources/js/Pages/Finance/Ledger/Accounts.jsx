import { useForm, router } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import LedgerShell, { inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const TYPE_LABEL = { asset: 'Asset', liability: 'Liability', equity: 'Equity', revenue: 'Revenue', expense: 'Expense' };

export default function Accounts({ accounts, types }) {
    const { data, setData, post, processing, errors, reset } = useForm({ code: '', name: '', type: 'expense', description: '' });

    const submit = (e) => {
        e.preventDefault();
        post('/finance/ledger/accounts', { preserveScroll: true, onSuccess: () => reset() });
    };

    const toggle = (account) =>
        router.put(`/finance/ledger/accounts/${account.id}`, {
            name: account.name,
            description: account.description,
            is_active: !account.is_active,
        }, { preserveScroll: true });

    return (
        <LedgerShell title="Chart of Accounts" subtitle="System accounts (locked) receive automatic postings from expenses, receipts and certificates.">
            <form onSubmit={submit} className={`${cardClass} p-4 flex flex-wrap items-end gap-3`}>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="block mb-1">Code</span>
                    <input required value={data.code} onChange={(e) => setData('code', e.target.value)} className={`${inputClass} w-24 font-mono`} placeholder="5610" />
                </label>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200 flex-1 min-w-48">
                    <span className="block mb-1">Name</span>
                    <input required value={data.name} onChange={(e) => setData('name', e.target.value)} className={`${inputClass} w-full`} placeholder="Site security services" />
                </label>
                <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    <span className="block mb-1">Type</span>
                    <select value={data.type} onChange={(e) => setData('type', e.target.value)} className={inputClass}>
                        {types.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
                    </select>
                </label>
                <button type="submit" disabled={processing} className={buttonClass}>Add account</button>
                {(errors.code || errors.name || errors.type) && (
                    <p className="w-full text-sm text-rose-500">{errors.code || errors.name || errors.type}</p>
                )}
            </form>

            <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full text-sm">
                    <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <tr>
                            <th className="text-left py-2 px-4 font-medium">Code</th>
                            <th className="text-left py-2 px-4 font-medium">Name</th>
                            <th className="text-left py-2 px-4 font-medium">Type</th>
                            <th className="text-right py-2 px-4 font-medium">Postings</th>
                            <th className="text-right py-2 px-4 font-medium">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                        {accounts.map((a) => (
                            <tr key={a.id} className={a.is_active ? '' : 'opacity-50'}>
                                <td className="py-2.5 px-4 font-mono">{a.code}</td>
                                <td className="py-2.5 px-4">
                                    <span className="inline-flex items-center gap-1.5">
                                        {a.name}
                                        {a.is_system && <Lock className="w-3 h-3 text-slate-400" aria-label="System account" />}
                                    </span>
                                </td>
                                <td className="py-2.5 px-4 text-slate-500">{TYPE_LABEL[a.type]}</td>
                                <td className="py-2.5 px-4 text-right font-mono">{a.lines_count}</td>
                                <td className="py-2.5 px-4 text-right">
                                    {a.is_system ? (
                                        <span className="text-slate-500">Active</span>
                                    ) : (
                                        <button type="button" onClick={() => toggle(a)} className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                                            {a.is_active ? 'Deactivate' : 'Activate'}
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </LedgerShell>
    );
}
