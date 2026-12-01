import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

export default function Show({ asset, categories }) {
    const today = new Date().toISOString().slice(0, 10);
    const dispose = useForm({ disposed_at: today, proceeds: '', payment_method: 'Bank Transfer' });
    const gain = Number(dispose.data.proceeds || 0) - Number(asset.net_book_value);

    const Field = ({ label, children }) => (
        <div><div className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">{label}</div><div className="mt-0.5">{children}</div></div>
    );

    return (
        <AuthenticatedLayout title={`${asset.asset_no} · ${asset.name}`} header="Finance & Commercial">
            <div className="max-w-5xl mx-auto space-y-6">
                <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">{asset.asset_no} · {asset.name}</h1>
                    <Link href="/finance/assets" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"><ArrowLeft className="w-3.5 h-3.5" /> Register</Link>
                </div>

                <div className={`${cardClass} p-4 grid gap-4 sm:grid-cols-4 text-xs text-slate-800 dark:text-slate-200`}>
                    <Field label="Category">{categories[asset.category]}</Field>
                    <Field label="Serial no.">{asset.serial_number ?? '—'}</Field>
                    <Field label="Fleet record">{asset.equipment ? `${asset.equipment.name} (${asset.equipment.plate_number ?? ''})` : '—'}</Field>
                    <Field label="Project">{asset.project?.name ?? 'Head office'}</Field>
                    <Field label="Acquired">{asset.acquisition_date?.slice(0, 10)} · {asset.acquired_via}</Field>
                    <Field label="Cost"><span className="font-mono">{money(asset.cost)}</span></Field>
                    <Field label="Residual value"><span className="font-mono">{money(asset.residual_value)}</span></Field>
                    <Field label="Useful life">{asset.useful_life_months} months · {money(asset.monthly_depreciation)}/month</Field>
                    <Field label="Accumulated depreciation"><span className="font-mono">{money(asset.accumulated_depreciation)}</span></Field>
                    <Field label="Net book value"><span className="font-mono font-black">{money(asset.net_book_value)}</span></Field>
                    <Field label="Status"><span className="uppercase font-bold">{asset.status.replace('_', ' ')}</span></Field>
                    {asset.status === 'disposed' && <Field label="Disposed">{asset.disposed_at?.slice(0, 10)} for {money(asset.disposal_proceeds)} ({Number(asset.disposal_gain_loss) >= 0 ? 'gain' : 'loss'} {money(Math.abs(asset.disposal_gain_loss))})</Field>}
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <div className="px-4 py-3 text-sm font-black text-slate-900 dark:text-white">Depreciation history</div>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider">
                            <tr><th className="text-left py-2 px-4">Month</th><th className="text-right py-2 px-4">Charge</th><th className="text-right py-2 px-4">Accumulated</th></tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {asset.depreciation_lines.length === 0 && <tr><td colSpan={3} className="py-6 text-center text-slate-500">Not depreciated yet.</td></tr>}
                            {asset.depreciation_lines.map((l) => (
                                <tr key={l.id}><td className="py-2 px-4 font-mono">{l.run?.period}</td><td className="py-2 px-4 text-right font-mono">{money(l.amount)}</td><td className="py-2 px-4 text-right font-mono">{money(l.accumulated_after)}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {asset.status !== 'disposed' && (
                    <form onSubmit={(e) => { e.preventDefault(); if (confirm(`Dispose of ${asset.asset_no}?`)) dispose.post(`/finance/assets/${asset.id}/dispose`, { preserveScroll: true }); }} className={`${cardClass} p-4 flex flex-wrap items-end gap-3`}>
                        <span className="w-full text-sm font-black text-slate-900 dark:text-white">Sell or scrap this asset</span>
                        <input type="date" required max={today} value={dispose.data.disposed_at} onChange={(e) => dispose.setData('disposed_at', e.target.value)} className={inputClass} aria-label="Disposal date" />
                        <input type="number" min="0" step="0.01" value={dispose.data.proceeds} onChange={(e) => dispose.setData('proceeds', e.target.value)} className={`${inputClass} font-mono`} placeholder="Sale proceeds (0 if scrapped)" aria-label="Proceeds" />
                        <select value={dispose.data.payment_method} onChange={(e) => dispose.setData('payment_method', e.target.value)} className={inputClass} aria-label="Received by">
                            <option>Bank Transfer</option><option>Cash</option>
                        </select>
                        <span className={`text-xs font-bold ${gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{gain >= 0 ? 'Gain' : 'Loss'} {money(Math.abs(gain))}</span>
                        <button type="submit" disabled={dispose.processing} className={buttonClass}>Record disposal</button>
                        {Object.values(dispose.errors).length > 0 && <p className="w-full text-xs text-rose-600">{Object.values(dispose.errors).join(' ')}</p>}
                    </form>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
