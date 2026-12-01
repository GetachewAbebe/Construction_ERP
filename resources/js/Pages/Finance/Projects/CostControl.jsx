import { useState } from 'react';
import { Link, router, useForm } from '@inertiajs/react';
import { ArrowLeft, Lock, LockOpen, Plus, Trash2, Target } from 'lucide-react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { money, inputClass, buttonClass, cardClass } from '@/Components/Ledger/LedgerShell';

const REASON_LABEL = {
    client_instruction: 'Client instruction',
    design_change: 'Design change',
    site_condition: 'Site condition',
    internal: 'Internal budget transfer',
};
const person = (u) => (u ? `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() : '—');

function Kpi({ label, value, tone }) {
    const tones = { good: 'text-emerald-600 dark:text-emerald-400', bad: 'text-rose-600 dark:text-rose-400' };
    return (
        <div className={`${cardClass} p-4`}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
            <div className={`text-lg font-black mt-1 tabular-nums ${tones[tone] ?? 'text-slate-900 dark:text-white'}`}>{value}</div>
        </div>
    );
}

function CostCodeEditor({ project, costCodes, categories, locked }) {
    const [editing, setEditing] = useState(null);
    const add = useForm({ code: '', name: '', category: 'materials', original_budget: '' });
    const edit = useForm({ name: '', category: '', original_budget: '' });

    const startEdit = (c) => {
        setEditing(c.id);
        edit.setData({ name: c.name, category: c.category, original_budget: c.original_budget });
    };

    return (
        <div className={`${cardClass} p-4 space-y-3`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-black text-slate-900 dark:text-white">Cost codes & budget</h2>
                {locked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300"><Lock className="w-3.5 h-3.5" /> Baseline locked: change budgets with a change order</span>
                ) : (
                    <button
                        type="button"
                        onClick={() => confirm('Lock the budget baseline? Original budgets can then only change through approved change orders.') && router.post(`/finance/projects/${project.id}/cost-control/lock-baseline`, {}, { preserveScroll: true })}
                        className={buttonClass}
                    >
                        <LockOpen className="w-4 h-4" /> Lock baseline
                    </button>
                )}
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-xs">
                    <thead className="text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        <tr>
                            <th className="text-left py-2 px-2">Code</th>
                            <th className="text-left py-2 px-2">Name</th>
                            <th className="text-left py-2 px-2">Category</th>
                            <th className="text-right py-2 px-2">Original budget</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                        {costCodes.map((c) => (editing === c.id ? (
                            <tr key={c.id}>
                                <td className="py-1.5 px-2 font-mono">{c.code}</td>
                                <td className="py-1.5 px-2"><input value={edit.data.name} onChange={(e) => edit.setData('name', e.target.value)} className={`${inputClass} w-full`} /></td>
                                <td className="py-1.5 px-2">
                                    <select value={edit.data.category} onChange={(e) => edit.setData('category', e.target.value)} className={inputClass}>
                                        {categories.map((k) => <option key={k} value={k}>{k}</option>)}
                                    </select>
                                </td>
                                <td className="py-1.5 px-2"><input type="number" min="0" step="0.01" disabled={locked} value={edit.data.original_budget} onChange={(e) => edit.setData('original_budget', e.target.value)} className={`${inputClass} w-full text-right font-mono`} /></td>
                                <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                    <button type="button" onClick={() => edit.put(`/finance/projects/${project.id}/cost-control/cost-codes/${c.id}`, { preserveScroll: true, onSuccess: () => setEditing(null) })} className="text-xs font-bold text-indigo-600">Save</button>
                                    <button type="button" onClick={() => setEditing(null)} className="ml-2 text-xs text-slate-500">Cancel</button>
                                </td>
                            </tr>
                        ) : (
                            <tr key={c.id}>
                                <td className="py-2 px-2 font-mono font-bold">{c.code}</td>
                                <td className="py-2 px-2">{c.name}</td>
                                <td className="py-2 px-2 text-slate-500">{c.category}</td>
                                <td className="py-2 px-2 text-right font-mono tabular-nums">{money(c.original_budget)}</td>
                                <td className="py-2 px-2 text-right whitespace-nowrap">
                                    <button type="button" onClick={() => startEdit(c)} className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Edit</button>
                                    {!locked && (
                                        <button type="button" aria-label={`Delete ${c.code}`} onClick={() => confirm(`Delete cost code ${c.code}?`) && router.delete(`/finance/projects/${project.id}/cost-control/cost-codes/${c.id}`, { preserveScroll: true })} className="ml-2 align-middle text-slate-400 hover:text-rose-500"><Trash2 className="w-3.5 h-3.5 inline" /></button>
                                    )}
                                </td>
                            </tr>
                        )))}
                    </tbody>
                </table>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); add.post(`/finance/projects/${project.id}/cost-control/cost-codes`, { preserveScroll: true, onSuccess: () => add.reset() }); }} className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <input required value={add.data.code} onChange={(e) => add.setData('code', e.target.value)} className={`${inputClass} w-24 font-mono`} placeholder="03.1" aria-label="Code" />
                <input required value={add.data.name} onChange={(e) => add.setData('name', e.target.value)} className={`${inputClass} flex-1 min-w-40`} placeholder="Concrete works" aria-label="Name" />
                <select value={add.data.category} onChange={(e) => add.setData('category', e.target.value)} className={inputClass} aria-label="Category">
                    {categories.map((k) => <option key={k} value={k}>{k}</option>)}
                </select>
                <input type="number" min="0" step="0.01" disabled={locked} value={locked ? '' : add.data.original_budget} onChange={(e) => add.setData('original_budget', e.target.value)} className={`${inputClass} w-36 text-right font-mono`} placeholder={locked ? 'via change order' : 'Budget'} aria-label="Original budget" />
                <button type="submit" disabled={add.processing} className={buttonClass}><Plus className="w-4 h-4" /> Add</button>
                {Object.values(add.errors).length > 0 && <p className="w-full text-xs text-rose-600">{Object.values(add.errors).join(' ')}</p>}
                {Object.values(edit.errors).length > 0 && <p className="w-full text-xs text-rose-600">{Object.values(edit.errors).join(' ')}</p>}
            </form>
        </div>
    );
}

function ChangeOrderForm({ project, costCodes, reasons }) {
    const form = useForm({ title: '', description: '', reason: 'client_instruction', contract_change: '', lines: [] });
    const setLine = (i, k, v) => form.setData('lines', form.data.lines.map((l, idx) => (idx === i ? { ...l, [k]: v } : l)));
    const budgetTotal = form.data.lines.reduce((s, l) => s + Number(l.budget_change || 0), 0);

    return (
        <form onSubmit={(e) => { e.preventDefault(); form.post(`/finance/projects/${project.id}/cost-control/change-orders`, { preserveScroll: true, onSuccess: () => form.reset() }); }} className={`${cardClass} p-4 space-y-3`}>
            <h2 className="text-sm font-black text-slate-900 dark:text-white">New change order</h2>
            <div className="grid gap-3 sm:grid-cols-3">
                <input required value={form.data.title} onChange={(e) => form.setData('title', e.target.value)} className={`${inputClass} sm:col-span-2`} placeholder="Title, e.g. Additional basement waterproofing" aria-label="Title" />
                <select value={form.data.reason} onChange={(e) => form.setData('reason', e.target.value)} className={inputClass} aria-label="Reason">
                    {reasons.map((r) => <option key={r} value={r}>{REASON_LABEL[r] ?? r}</option>)}
                </select>
                <textarea rows={2} value={form.data.description} onChange={(e) => form.setData('description', e.target.value)} className={`${inputClass} sm:col-span-2`} placeholder="Instruction reference, scope, justification" aria-label="Description" />
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    <span className="block mb-1">Contract value change (ETB)</span>
                    <input type="number" step="0.01" value={form.data.contract_change} onChange={(e) => form.setData('contract_change', e.target.value)} className={`${inputClass} w-full text-right font-mono`} placeholder="0 for internal transfers" />
                </label>
            </div>

            <div className="space-y-2">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">Budget changes by cost code (negative to reduce)</div>
                {form.data.lines.map((l, i) => (
                    <div key={i} className="flex gap-2">
                        <select required value={l.project_cost_code_id} onChange={(e) => setLine(i, 'project_cost_code_id', e.target.value)} className={`${inputClass} flex-1`} aria-label="Cost code">
                            <option value="">Cost code</option>
                            {costCodes.map((c) => <option key={c.id} value={c.id}>{c.code} {c.name}</option>)}
                        </select>
                        <input type="number" step="0.01" required value={l.budget_change} onChange={(e) => setLine(i, 'budget_change', e.target.value)} className={`${inputClass} w-40 text-right font-mono`} aria-label="Budget change" />
                        <button type="button" aria-label="Remove line" onClick={() => form.setData('lines', form.data.lines.filter((_, idx) => idx !== i))} className="p-2 text-slate-400 hover:text-rose-500"><Trash2 className="w-4 h-4" /></button>
                    </div>
                ))}
                <div className="flex items-center justify-between">
                    <button type="button" disabled={costCodes.length === 0} onClick={() => form.setData('lines', [...form.data.lines, { project_cost_code_id: '', budget_change: '' }])} className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 disabled:opacity-40"><Plus className="w-4 h-4" /> Add budget line</button>
                    {form.data.lines.length > 0 && <span className="text-xs text-slate-500">Net budget change: <strong className="font-mono">{money(budgetTotal)}</strong></span>}
                </div>
            </div>

            {Object.values(form.errors).length > 0 && <p className="text-xs text-rose-600">{Object.values(form.errors).join(' ')}</p>}
            <div className="flex justify-end"><button type="submit" disabled={form.processing} className={buttonClass}>Submit for approval</button></div>
        </form>
    );
}

export default function CostControl({ project, report, costCodes, changeOrders, categories, reasons }) {
    const s = report.summary;
    const approve = (co) => confirm(`Approve ${co.change_order_no}?`) && router.post(`/finance/projects/${project.id}/cost-control/change-orders/${co.id}/approve`, {}, { preserveScroll: true });
    const reject = (co) => {
        const reason = window.prompt(`Reason for rejecting ${co.change_order_no}?`);
        if (reason) router.post(`/finance/projects/${project.id}/cost-control/change-orders/${co.id}/reject`, { rejection_reason: reason }, { preserveScroll: true });
    };

    return (
        <AuthenticatedLayout title={`Cost Control · ${project.name}`} header="Projects & Billing">
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
                            <Target className="w-7 h-7 text-indigo-600 dark:text-indigo-400" /> {project.name}: Cost Control
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Budget vs commitments vs actual cost by cost code. Actuals come from the general ledger.</p>
                    </div>
                    <Link href={`/finance/projects/${project.id}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">
                        <ArrowLeft className="w-3.5 h-3.5" /> Project
                    </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Kpi label="Revised contract value" value={`${money(s.revised_contract)} ETB`} />
                    <Kpi label="Revenue certified to date" value={`${money(s.revenue_to_date)} ETB`} />
                    <Kpi label="Forecast final cost" value={`${money(s.forecast_cost)} ETB`} />
                    <Kpi label="Forecast margin" value={`${money(s.forecast_margin)} ETB`} tone={s.forecast_margin >= 0 ? 'good' : 'bad'} />
                </div>
                <p className="text-xs text-slate-500">
                    Original contract {money(s.original_contract)} + approved variations {money(s.approved_variations)}. Forecast final cost = actual cost to date + open commitments (POs not yet received, subcontract balance not yet certified).
                </p>

                <div className={`${cardClass} overflow-x-auto`}>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-3 px-3">Cost code</th>
                                <th className="text-right py-3 px-3">Original</th>
                                <th className="text-right py-3 px-3">Changes</th>
                                <th className="text-right py-3 px-3">Revised budget</th>
                                <th className="text-right py-3 px-3">Committed</th>
                                <th className="text-right py-3 px-3">Actual</th>
                                <th className="text-right py-3 px-3">Forecast</th>
                                <th className="text-right py-3 px-3">Variance</th>
                                <th className="text-right py-3 px-3">% spent</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {report.rows.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-slate-500">Add cost codes below to start tracking this project's budget.</td></tr>}
                            {report.rows.map((r) => (
                                <tr key={r.id ?? 'unallocated'} className={r.id ? '' : 'bg-amber-50/50 dark:bg-amber-950/20'}>
                                    <td className="py-2.5 px-3"><span className="font-mono font-bold">{r.code}</span> {r.name}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(r.original_budget)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{r.approved_changes ? money(r.approved_changes) : '—'}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">{money(r.revised_budget)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(r.committed)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(r.actual)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(r.forecast)}</td>
                                    <td className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${r.variance < 0 ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'}`}>{money(r.variance)}</td>
                                    <td className="py-2.5 px-3 text-right font-mono">{r.percent_spent === null ? '—' : `${r.percent_spent}%`}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-slate-50 dark:bg-slate-800/60 font-black text-slate-900 dark:text-white">
                            <tr>
                                <td className="py-3 px-3">Total</td>
                                {['original_budget', 'approved_changes', 'revised_budget', 'committed', 'actual', 'forecast'].map((k) => (
                                    <td key={k} className="py-3 px-3 text-right font-mono tabular-nums">{money(report.totals[k])}</td>
                                ))}
                                <td className={`py-3 px-3 text-right font-mono tabular-nums ${report.totals.variance < 0 ? 'text-rose-600' : ''}`}>{money(report.totals.variance)}</td>
                                <td />
                            </tr>
                        </tfoot>
                    </table>
                </div>

                <div className="grid gap-6 xl:grid-cols-2">
                    <CostCodeEditor project={project} costCodes={costCodes} categories={categories} locked={Boolean(project.budget_locked_at)} />
                    <ChangeOrderForm project={project} costCodes={costCodes} reasons={reasons} />
                </div>

                <div className={`${cardClass} overflow-x-auto`}>
                    <div className="px-4 py-3 text-sm font-black text-slate-900 dark:text-white">Change orders</div>
                    <table className="w-full text-xs">
                        <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                            <tr>
                                <th className="text-left py-2.5 px-3">No.</th>
                                <th className="text-left py-2.5 px-3">Title</th>
                                <th className="text-left py-2.5 px-3">Budget lines</th>
                                <th className="text-right py-2.5 px-3">Contract change</th>
                                <th className="text-left py-2.5 px-3">Status</th>
                                <th />
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
                            {changeOrders.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-slate-500">No change orders.</td></tr>}
                            {changeOrders.map((co) => (
                                <tr key={co.id}>
                                    <td className="py-2.5 px-3 font-mono font-bold">{co.change_order_no}</td>
                                    <td className="py-2.5 px-3">
                                        {co.title}
                                        <div className="text-slate-500">{REASON_LABEL[co.reason]} · by {person(co.submitter)}{co.approver && ` · approved by ${person(co.approver)}`}</div>
                                        {co.status === 'rejected' && co.rejection_reason && <div className="text-rose-600">Rejected: {co.rejection_reason}</div>}
                                    </td>
                                    <td className="py-2.5 px-3">
                                        {co.lines.length === 0 ? '—' : co.lines.map((l) => (
                                            <div key={l.id} className="font-mono">{l.cost_code?.code} {Number(l.budget_change) > 0 ? '+' : ''}{money(l.budget_change)}</div>
                                        ))}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{money(co.contract_change)}</td>
                                    <td className="py-2.5 px-3">
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${co.status === 'approved' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : co.status === 'rejected' ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300' : 'bg-violet-50 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300'}`}>
                                            {co.status === 'pending_approval' ? 'awaiting approval' : co.status}
                                        </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                                        {co.status === 'pending_approval' && co.can?.reject && (!co.can.approve
                                            ? <span className="text-slate-500">Needs another approver</span>
                                            : (
                                                <>
                                                    <button type="button" onClick={() => reject(co)} className="text-xs font-bold text-rose-600 mr-3">Reject</button>
                                                    <button type="button" onClick={() => approve(co)} className="text-xs font-bold text-emerald-600">Approve</button>
                                                </>
                                            ))}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
