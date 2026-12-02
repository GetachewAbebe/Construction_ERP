import { useState } from 'react';
import useWidth from '@/hooks/useWidth';
import { compactNumber, money } from '@/lib/format';

const LABELS = { received: 'Received', paid: 'Paid' };
const COLORS = ['var(--chart-1)', 'var(--chart-2)'];
const HEIGHT = 240;
const PAD = { top: 12, right: 8, bottom: 28, left: 44 };
const BAR = 18;
const GAP = 2;

/** A round step so the axis reads 0 / 2M / 4M, never 2.3M. */
function axis(max) {
    if (max <= 0) return [0];
    const raw = max / 4;
    const magnitude = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw);
    return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

/** A column with rounded top corners standing on the baseline. */
function column(x, y, height) {
    const r = Math.min(4, height);
    return `M${x} ${y + height}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + BAR - r}Q${x + BAR} ${y} ${x + BAR} ${y + r}V${y + height}Z`;
}

/** Two amounts per month, side by side: by default money received and paid. `labels` names the two keys of each row. */
export default function CashFlowChart({ data, labels = LABELS, empty = 'Nothing recorded in the last six months.', format = money, unit = 'ETB' }) {
    const series = Object.keys(labels).slice(0, 2).map((key, n) => ({ key, label: labels[key], color: COLORS[n] }));
    const [box, width] = useWidth(640);
    const [hovered, setHovered] = useState(null);
    const [asTable, setAsTable] = useState(false);

    const max = Math.max(0, ...data.flatMap((row) => series.map((s) => row[s.key])));
    const ticks = axis(max);
    const top = ticks[ticks.length - 1] || 1;
    const plot = { width: width - PAD.left - PAD.right, height: HEIGHT - PAD.top - PAD.bottom };
    const band = plot.width / data.length;
    const y = (value) => PAD.top + plot.height - (value / top) * plot.height;

    if (max === 0) {
        return <p className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">{empty}</p>;
    }

    return (
        <div>
            <div className="flex items-center justify-between gap-4 mb-2">
                <ul className="flex gap-4 text-sm text-slate-600 dark:text-slate-300">
                    {series.map((s) => (
                        <li key={s.key} className="flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />{s.label}
                        </li>
                    ))}
                </ul>
                <button type="button" onClick={() => setAsTable(!asTable)} className="text-sm font-semibold text-blue-700 dark:text-blue-400 hover:underline">
                    {asTable ? 'Show chart' : 'Show table'}
                </button>
            </div>

            {asTable ? (
                <table className="w-full text-sm">
                    <thead>
                        <tr className="text-left text-slate-500 dark:text-slate-400">
                            <th className="py-1.5 font-medium">Month</th>
                            {series.map((s) => <th key={s.key} className="py-1.5 font-medium text-right">{s.label}{unit ? ` (${unit})` : ''}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map((row) => (
                            <tr key={row.month} className="border-t border-slate-100 dark:border-slate-800">
                                <td className="py-1.5">{row.month}</td>
                                {series.map((s) => <td key={s.key} className="py-1.5 text-right tabular-nums">{format(row[s.key])}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <div className="relative" ref={box}>
                    <svg viewBox={`0 0 ${width} ${HEIGHT}`} width={width} height={HEIGHT} className="block" role="img" aria-label={`${series.map((s) => s.label).join(' and ')} per month`}>
                        {ticks.map((tick) => (
                            <g key={tick}>
                                <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth="1" />
                                <text x={PAD.left - 8} y={y(tick) + 4} textAnchor="end" fontSize="12" className="fill-slate-500 dark:fill-slate-400">{compactNumber(tick)}</text>
                            </g>
                        ))}
                        {data.map((row, i) => {
                            const centre = PAD.left + band * (i + 0.5);
                            return (
                                <g
                                    key={row.month}
                                    tabIndex={0}
                                    aria-label={`${row.month}: ${series.map((s) => `${s.label} ${format(row[s.key])}`).join(', ')}`}
                                    onPointerEnter={() => setHovered(i)}
                                    onPointerLeave={() => setHovered(null)}
                                    onFocus={() => setHovered(i)}
                                    onBlur={() => setHovered(null)}
                                    className="outline-none"
                                >
                                    <rect x={centre - band / 2} y={PAD.top} width={band} height={plot.height} className={hovered === i ? 'fill-slate-100 dark:fill-slate-800' : 'fill-transparent'} />
                                    {series.map((s, n) => row[s.key] > 0 && (
                                        <path key={s.key} d={column(centre + (n === 0 ? -BAR - GAP / 2 : GAP / 2), y(row[s.key]), PAD.top + plot.height - y(row[s.key]))} fill={s.color} />
                                    ))}
                                    <text x={centre} y={HEIGHT - 8} textAnchor="middle" fontSize="12" className="fill-slate-500 dark:fill-slate-400">{row.month.split(' ')[0]}</text>
                                </g>
                            );
                        })}
                    </svg>
                    {hovered !== null && (
                        <div
                            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm shadow-md"
                            style={{ left: `${Math.min(85, Math.max(15, ((PAD.left + band * (hovered + 0.5)) / width) * 100))}%` }}
                        >
                            <div className="text-slate-500 dark:text-slate-400">{data[hovered].month}</div>
                            {series.map((s) => (
                                <div key={s.key} className="flex items-center gap-2">
                                    <span className="w-3 h-0.5 rounded" style={{ background: s.color }} aria-hidden />
                                    <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{format(data[hovered][s.key])}</span>
                                    <span className="text-slate-500 dark:text-slate-400">{s.label}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
