import { Link } from '@inertiajs/react';
import { CheckCircle2, AlertTriangle, Scale } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, cardClass } from '@/Components/Ledger/LedgerShell';

const qty = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 3 });

export default function Valuation({ groups, totalValue, ledgerBalance, difference, uncostedCount }) {
    const reconciled = Math.abs(difference) < 0.01;

    return (
        <AuthenticatedLayout title="Inventory Valuation" header="Inventory & Store">
            <div className="space-y-6">
                <div className="pb-2 border-b border-slate-200 dark:border-slate-800">
                    <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                        <Scale className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Inventory Valuation
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Stock owned (on hand plus tools out on loan) at moving-average cost, checked against the Inventory account in the ledger.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className={`${cardClass} p-4`}>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Stock value</div>
                        <div className="text-xl font-black mt-1 tabular-nums text-slate-900 dark:text-white">{money(totalValue)} ETB</div>
                    </div>
                    <div className={`${cardClass} p-4`}>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Inventory account (1300)</div>
                        <div className="text-xl font-black mt-1 tabular-nums text-slate-900 dark:text-white">{money(ledgerBalance)} ETB</div>
                    </div>
                    <div className={`${cardClass} p-4 ${reconciled ? '' : 'border-rose-300 dark:border-rose-800'}`}>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Difference</div>
                        <div className={`text-xl font-black mt-1 tabular-nums flex items-center gap-2 ${reconciled ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                            {reconciled ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                            {reconciled ? 'Reconciled' : `${money(difference)} ETB`}
                        </div>
                    </div>
                </div>

                {uncostedCount > 0 && (
                    <div className="rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-200">
                        {uncostedCount} stocked item{uncostedCount === 1 ? ' has' : 's have'} no cost yet (entered before costing). Open the item and set its opening unit cost so it is valued in the books.
                    </div>
                )}

                {groups.length === 0 && <div className={`${cardClass} p-10 text-center text-xs text-slate-500`}>No stock on hand.</div>}

                {groups.map((g) => (
                    <div key={g.warehouse.id} className={`${cardClass} overflow-x-auto`}>
                        <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/60">
                            <span className="text-xs font-black text-slate-900 dark:text-white">{g.warehouse.name} <span className="font-mono text-slate-500">({g.warehouse.code})</span></span>
                            <span className="text-xs font-black font-mono tabular-nums">{money(g.value)} ETB</span>
                        </div>
                        <table className="w-full text-xs">
                            <thead className="text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                <tr>
                                    <th className="text-left py-2 px-4">Item</th>
                                    <th className="text-right py-2 px-4">On hand</th>
                                    <th className="text-right py-2 px-4">On loan</th>
                                    <th className="text-right py-2 px-4">Unit cost</th>
                                    <th className="text-right py-2 px-4">Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                                {g.rows.map((r) => (
                                    <tr key={r.id}>
                                        <td className="py-2 px-4">
                                            <Link href={`/inventory/items/${r.id}/edit`} className="hover:text-indigo-600 hover:underline">{r.name}</Link>
                                            <span className="text-slate-500 font-mono"> {r.item_no}</span>
                                        </td>
                                        <td className="py-2 px-4 text-right font-mono">{qty(r.on_hand)} {r.unit}</td>
                                        <td className="py-2 px-4 text-right font-mono">{r.on_loan > 0 ? qty(r.on_loan) : '—'}</td>
                                        <td className={`py-2 px-4 text-right font-mono ${r.unit_cost > 0 ? '' : 'text-amber-600 font-bold'}`}>{r.unit_cost > 0 ? money(r.unit_cost) : 'not costed'}</td>
                                        <td className="py-2 px-4 text-right font-mono tabular-nums">{money(r.value)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ))}
            </div>
        </AuthenticatedLayout>
    );
}
