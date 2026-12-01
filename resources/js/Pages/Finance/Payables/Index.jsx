import { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import PayablesShell, { StatusBadge } from '@/Components/Payables/PayablesShell';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

function Stat({ label, value, tone = 'slate' }) {
    const tones = {
        slate: 'text-slate-900 dark:text-white',
        rose: 'text-rose-600 dark:text-rose-400',
        amber: 'text-amber-600 dark:text-amber-400',
        violet: 'text-violet-600 dark:text-violet-400',
    };
    return (
        <div className={`${cardClass} p-4`}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
            <div className={`text-xl font-black mt-1 tabular-nums ${tones[tone]}`}>{value}</div>
        </div>
    );
}

export default function Index({ invoices, filters, vendors, stats }) {
    const [form, setForm] = useState({ q: filters.q ?? '', status: filters.status ?? '', vendor_id: filters.vendor_id ?? '' });
    const today = new Date().toISOString().slice(0, 10);

    const apply = (e) => {
        e.preventDefault();
        router.get('/finance/payables', Object.fromEntries(Object.entries(form).filter(([, v]) => v !== '')), { preserveState: true });
    };

    return (
        <PayablesShell
            title="Supplier Invoices"
            subtitle="Invoices are matched to the PO and goods received, approved by a second person, then paid."
            actions={<Link href="/finance/payables/create" className={buttonClass}><Plus className="w-4 h-4" /> Record supplier invoice</Link>}
        >
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat label="Outstanding payables" value={`${money(stats.outstanding)} ETB`} />
                <Stat label="Overdue" value={`${money(stats.overdue)} ETB`} tone="rose" />
                <Stat label="Due in next 7 days" value={`${money(stats.due_7_days)} ETB`} tone="amber" />
                <Stat label="Awaiting approval" value={stats.pending_approval} tone="violet" />
            </div>

            <form onSubmit={apply} className="flex flex-wrap items-end gap-3">
                <input type="search" placeholder="Invoice number" value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} className={`${inputClass} w-52`} />
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={inputClass} aria-label="Status">
                    <option value="">All statuses</option>
                    <option value="pending_approval">Awaiting approval</option>
                    <option value="approved">Approved · unpaid</option>
                    <option value="partially_paid">Partially paid</option>
                    <option value="overdue">Overdue</option>
                    <option value="paid">Paid</option>
                    <option value="rejected">Rejected</option>
                </select>
                <select value={form.vendor_id} onChange={(e) => setForm({ ...form, vendor_id: e.target.value })} className={inputClass} aria-label="Supplier">
                    <option value="">All suppliers</option>
                    {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                </select>
                <button type="submit" className={buttonClass}>Filter</button>
            </form>

            <div className={`${cardClass} overflow-x-auto`}>
                <table className="w-full text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        <tr>
                            <th className="text-left py-3 px-4">Invoice</th>
                            <th className="text-left py-3 px-4">Supplier</th>
                            <th className="text-left py-3 px-4">PO</th>
                            <th className="text-left py-3 px-4">Due</th>
                            <th className="text-right py-3 px-4">Net payable</th>
                            <th className="text-right py-3 px-4">Balance</th>
                            <th className="text-left py-3 px-4">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                        {invoices.data.length === 0 && (
                            <tr><td colSpan={7} className="py-10 text-center text-slate-500">No supplier invoices yet. Record one once goods have been received against a PO.</td></tr>
                        )}
                        {invoices.data.map((inv) => {
                            const open = inv.status === 'approved' || inv.status === 'partially_paid';
                            const overdue = open && inv.due_date?.slice(0, 10) < today;
                            return (
                                <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="py-2.5 px-4">
                                        <Link href={`/finance/payables/${inv.id}`} className="font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline">{inv.invoice_no}</Link>
                                        <div className="text-slate-500">Supplier # {inv.vendor_invoice_no}</div>
                                    </td>
                                    <td className="py-2.5 px-4">{inv.vendor?.name}</td>
                                    <td className="py-2.5 px-4 font-mono">{inv.purchase_order?.po_no}</td>
                                    <td className={`py-2.5 px-4 ${overdue ? 'text-rose-600 font-bold' : ''}`}>{inv.due_date?.slice(0, 10)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(inv.net_payable)}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold">{money(inv.balance_due)}</td>
                                    <td className="py-2.5 px-4"><StatusBadge status={inv.status} overdue={overdue} /></td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {invoices.links && invoices.links.length > 3 && (
                <div className="flex justify-end gap-1 text-xs">
                    {invoices.links.map((link, idx) => (
                        <Link key={idx} href={link.url || '#'} dangerouslySetInnerHTML={{ __html: link.label }}
                            className={`px-3 py-1 rounded-lg font-semibold ${link.active ? 'bg-indigo-600 text-white' : link.url ? 'border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800' : 'text-slate-400'}`} />
                    ))}
                </div>
            )}
        </PayablesShell>
    );
}
