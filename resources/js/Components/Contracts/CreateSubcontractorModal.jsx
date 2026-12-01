import { X } from 'lucide-react';
import CostCodeSelect from '@/Components/Projects/CostCodeSelect';

export default function CreateSubcontractorModal({ costCodes, createForm, handleCreateSubmit, projects, setShowCreateModal }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="font-extrabold text-slate-900 dark:text-white text-base">
                    Register Specialty Trade Contract
                </h3>
                <button
                    onClick={() => setShowCreateModal(false)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Subcontractor / Trade Firm Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                        type="text"
                        required
                        value={createForm.data.name}
                        onChange={(e) => createForm.setData('name', e.target.value)}
                        placeholder="e.g. Abyssinia Steel Fixing PLC"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                    />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Specialty Trade <span className="text-rose-500">*</span>
                        </label>
                        <select
                            value={createForm.data.trade}
                            onChange={(e) => createForm.setData('trade', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        >
                            <option value="Masonry & Concrete Works">Masonry & Concrete</option>
                            <option value="Steel Fixing & Rebar">Steel Fixing & Rebar</option>
                            <option value="Formwork & Scaffolding">Formwork & Scaffolding</option>
                            <option value="Electrical Installation">Electrical Installation</option>
                            <option value="Plumbing & Sanitary">Plumbing & Sanitary</option>
                            <option value="Plastering & Painting">Plastering & Painting</option>
                            <option value="Earthworks & Excavation">Earthworks & Excavation</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Assigned Project
                        </label>
                        <select
                            value={createForm.data.project_id}
                            onChange={(e) => createForm.setData('project_id', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        >
                            <option value="">Company-Wide / Multiple</option>
                            {projects.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>

                    <CostCodeSelect costCodes={costCodes} projectId={createForm.data.project_id} value={createForm.data.project_cost_code_id} onChange={(v) => createForm.setData('project_cost_code_id', v)} error={createForm.errors.project_cost_code_id} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Total Contract Sum (ETB) <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            required
                            value={createForm.data.contract_sum}
                            onChange={(e) => createForm.setData('contract_sum', e.target.value)}
                            placeholder="500,000.00"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white font-mono"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Contract Number
                        </label>
                        <input
                            type="text"
                            value={createForm.data.contract_number}
                            onChange={(e) => createForm.setData('contract_number', e.target.value)}
                            placeholder="Auto-generated if blank"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Contact Person
                        </label>
                        <input
                            type="text"
                            value={createForm.data.contact_person}
                            onChange={(e) => createForm.setData('contact_person', e.target.value)}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Phone Number
                        </label>
                        <input
                            type="text"
                            value={createForm.data.phone}
                            onChange={(e) => createForm.setData('phone', e.target.value)}
                            placeholder="+251 9..."
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                        />
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setShowCreateModal(false)}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={createForm.processing}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer"
                    >
                        Register Contract
                    </button>
                </div>
            </form>
        </div>
    );
}
