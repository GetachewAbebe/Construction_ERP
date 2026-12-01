import { Building2 } from 'lucide-react';

export default function RollDetails({ data, errors, projects, setData, supervisors }) {
    return (
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-600" />
                Work Site & General Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Project Work Site *
                    </label>
                    <select
                        required
                        value={data.project_id}
                        onChange={(e) => setData('project_id', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    >
                        <option value="">Select Project Site</option>
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>{p.name} ({p.location || 'Site'})</option>
                        ))}
                    </select>
                    {errors.project_id && <p className="text-rose-500 text-[10px] mt-1">{errors.project_id}</p>}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Work Date *
                    </label>
                    <input
                        type="date"
                        required
                        value={data.date}
                        onChange={(e) => setData('date', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                    {errors.date && <p className="text-rose-500 text-[10px] mt-1">{errors.date}</p>}
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Site Foreman / Supervisor
                    </label>
                    <select
                        value={data.supervisor_id}
                        onChange={(e) => setData('supervisor_id', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    >
                        <option value="">Select Supervisor</option>
                        {supervisors.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Activity / Work Description
                    </label>
                    <input
                        type="text"
                        placeholder="e.g. Concrete casting, formwork, steel fixing"
                        value={data.title}
                        onChange={(e) => setData('title', e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                </div>
            </div>
        </div>
    );
}
