import { Link, router, useForm } from '@inertiajs/react';
import { Building, Plus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const STATUS = {
    active: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
    fully_depreciated: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    disposed: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};

export default function Index({ assets, categories, totals, depreciation }) {
    const run = useForm({ period: depreciation.next_period ?? depreciation.period });

    return (
        <AuthenticatedLayout title="Fixed Assets" header="Finance & Commercial">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                            <Building className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Fixed Asset Register
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Plant, vehicles, tools and buildings at cost, depreciated monthly (straight line) and charged to their project.</p>
                    </div>
                    <Link href="/finance/assets/create" className={buttonClass}><Plus className="w-4 h-4" /> Register asset</Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className={`${cardClass} p-4`}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cost</div><div className="text-lg font-black mt-1 tabular-nums">{money(totals.cost)} ETB</div></div>
                    <div className={`${cardClass} p-4`}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Accumulated depreciation</div><div className="text-lg font-black mt-1 tabular-nums">{money(totals.accumulated)} ETB</div></div>
                    <div className={`${cardClass} p-4`}><div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Net book value</div><div className="text-lg font-black mt-1 tabular-nums">{money(totals.cost - totals.accumulated)} ETB</div></div>
                </div>

                <div className={`${cardClass} p-4 space-y-3`}>
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">Monthly depreciation</h2>
                    <form onSubmit={(e) => { e.preventDefault(); if (confirm(`Post depreciation for ${run.data.period}?`)) run.post('/finance/assets/depreciation', { preserveScroll: true }); }} className="flex flex-wrap items-end gap-3">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                            <span className="block mb-1">Month</span>
                            <input type="month" required readOnly={Boolean(depreciation.next_period)} value={run.data.period}
                                onChange={(e) => { run.setData('period', e.target.value); router.get('/finance/assets', { period: e.target.value }, { preserveState: true, preserveScroll: true, only: ['depreciation'] }); }}
                                className={inputClass} />
                        </label>
                        <div className="text-xs text-slate-600 dark:text-slate-300 pb-2">
                            {depreciation.preview_count > 0
                                ? <>Will charge <strong className="font-mono">{money(depreciation.preview_total)} ETB</strong> across {depreciation.preview_count} assets.</>
                                : 'Nothing to depreciate for this month.'}
                            {depreciation.next_period && <span className="text-slate-500"> Months are posted in order; next is {depreciation.next_period}.</span>}
                        </div>
                        <button type="submit" disabled={run.processing || depreciation.preview_count === 0} className={buttonClass}>Post depreciation</button>
                    </form>
                    {depreciation.runs.length > 0 && (
                        <div className="flex flex-wrap gap-2 text-[11px]">
                            {depreciation.runs.map((r) => <span key={r.id} className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono">{r.period}: {money(r.total_amount)}</span>)}
                        </div>
                    )}
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-3">Asset</th>
                                <th className="text-left py-3 px-3">Category</th>
                                <th className="text-left py-3 px-3">Project</th>
                                <th className="text-left py-3 px-3">Acquired</th>
                                <th className="text-right py-3 px-3">Cost</th>
                                <th className="text-right py-3 px-3">Monthly</th>
                                <th className="text-right py-3 px-3">Accumulated</th>
                                <th className="text-right py-3 px-3">Net book value</th>
                                <th className="text-left py-3 px-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {assets.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-slate-500">No assets registered yet.</td></tr>}
                            {assets.map((a) => (
                                <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="py-2.5 px-3">
                                        <Link href={`/finance/assets/${a.id}`} className="font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline">{a.asset_no}</Link>
                                        <div>{a.name}{a.equipment && <span className="text-slate-500"> · {a.equipment.plate_number}</span>}</div>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500">{categories[a.category] ?? a.category}</td>
                                    <td className="py-2.5 px-3">{a.project?.name ?? '—'}</td>
                                    <td className="py-2.5 px-3">{a.acquisition_date?.slice(0, 10)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(a.cost)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{a.status === 'active' ? money(a.monthly_depreciation) : '—'}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(a.accumulated_depreciation)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">{money(a.net_book_value)}</td>
                                    <td className="py-2.5 px-3"><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${STATUS[a.status]}`}>{a.status.replace('_', ' ')}</span></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
