import { Link, router } from '@inertiajs/react';
import { PackageMinus, Plus } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

export default function Index({ issues, projects, filters }) {
    return (
        <AuthenticatedLayout title="Store Issues" header="Inventory & Store">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                            <PackageMinus className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> Store Issue Vouchers
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Materials issued from store to projects, charged to the project at moving-average cost.</p>
                    </div>
                    <Link href="/inventory/issues/create" className={buttonClass}><Plus className="w-4 h-4" /> Issue materials</Link>
                </div>

                <select value={filters.project_id ?? ''} onChange={(e) => router.get('/inventory/issues', e.target.value ? { project_id: e.target.value } : {}, { preserveState: true })} className={inputClass} aria-label="Project">
                    <option value="">All projects</option>
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-4">Voucher</th>
                                <th className="text-left py-3 px-4">Date</th>
                                <th className="text-left py-3 px-4">Project</th>
                                <th className="text-left py-3 px-4">From</th>
                                <th className="text-left py-3 px-4">Issued to</th>
                                <th className="text-right py-3 px-4">Lines</th>
                                <th className="text-right py-3 px-4">Value (ETB)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {issues.data.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-slate-500">No materials issued yet.</td></tr>}
                            {issues.data.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                    <td className="py-2.5 px-4"><Link href={`/inventory/issues/${s.id}`} className="font-mono font-bold text-indigo-600 dark:text-indigo-400 hover:underline">{s.issue_no}</Link></td>
                                    <td className="py-2.5 px-4">{s.issue_date?.slice(0, 10)}</td>
                                    <td className="py-2.5 px-4">{s.project?.name}</td>
                                    <td className="py-2.5 px-4">{s.warehouse?.name}</td>
                                    <td className="py-2.5 px-4">{s.issued_to}</td>
                                    <td className="py-2.5 px-4 text-right font-mono">{s.items_count}</td>
                                    <td className="py-2.5 px-4 text-right font-mono tabular-nums">{money(s.total_value)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {issues.links && issues.links.length > 3 && (
                    <div className="flex justify-end gap-1 text-xs">
                        {issues.links.map((link, idx) => (
                            <Link key={idx} href={link.url || '#'} dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`px-3 py-1 rounded-lg font-semibold ${link.active ? 'bg-indigo-600 text-white' : link.url ? 'border border-slate-200 dark:border-slate-800' : 'text-slate-400'}`} />
                        ))}
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
