/** How much of something is used, 0 to 100. The fill is drawn to scale: 0 % is empty. */
export default function Meter({ value, label }) {
    const width = Math.min(100, Math.max(0, Number(value) || 0));
    const fill = value > 100 ? 'bg-rose-600' : value > 90 ? 'bg-amber-500' : 'bg-blue-700 dark:bg-blue-400';

    return (
        <div className="flex items-center gap-2" role="meter" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
            <div className="h-1.5 flex-1 min-w-16 rounded-full bg-slate-100 dark:bg-slate-800">
                {width > 0 && <div className={`h-1.5 rounded-full ${fill}`} style={{ width: `${width}%` }} />}
            </div>
            <span className="w-10 text-right text-sm tabular-nums text-slate-700 dark:text-slate-300">{Math.round(value)}%</span>
        </div>
    );
}
