/**
 * Cost code picker for the selected project. Renders nothing when the project has no cost codes.
 */
export default function CostCodeSelect({ costCodes = [], projectId, value, onChange, error, className = '', labelClassName = '' }) {
    const options = costCodes.filter((c) => String(c.project_id) === String(projectId));
    if (!projectId || options.length === 0) return null;

    return (
        <div>
            <label className={labelClassName || 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1'}>
                Cost Code
            </label>
            <select
                value={value ?? ''}
                onChange={(e) => onChange(e.target.value)}
                className={className || 'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white'}
            >
                <option value="">Not allocated</option>
                {options.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
            </select>
            {error && <p className="mt-1 text-[11px] text-rose-500">{error}</p>}
        </div>
    );
}
