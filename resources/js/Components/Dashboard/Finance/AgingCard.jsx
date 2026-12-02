import { Link } from '@inertiajs/react';
import Card from '@/Components/ui/Card';
import { money, shortMoney } from '@/lib/format';

const BUCKETS = [
    ['current', 'Not yet due'],
    ['d1_30', '1–30 days late'],
    ['d31_60', '31–60 days late'],
    ['d61_90', '61–90 days late'],
    ['d90_plus', 'Over 90 days late'],
];

// Later buckets are darker: the older the debt, the more it matters.
const SHADES = ['bg-slate-300 dark:bg-slate-600', 'bg-amber-300 dark:bg-amber-700', 'bg-amber-500', 'bg-rose-500', 'bg-rose-700'];

function Aging({ title, totals, href }) {
    const total = Number(totals?.total) || 0;

    return (
        <div>
            <div className="flex items-baseline justify-between gap-3">
                <Link href={href} className="text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-700 dark:hover:text-blue-400">{title}</Link>
                <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{shortMoney(total)}</span>
            </div>
            {total > 0 ? (
                <>
                    <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="img" aria-label={`${title} by age`}>
                        {BUCKETS.map(([key], n) => totals[key] > 0 && (
                            <div key={key} className={SHADES[n]} style={{ width: `${(totals[key] / total) * 100}%` }} />
                        ))}
                    </div>
                    <dl className="mt-3 grid grid-cols-1 gap-1 text-sm">
                        {BUCKETS.map(([key, label], n) => (
                            <div key={key} className="flex items-center gap-2">
                                <span className={`h-2.5 w-2.5 rounded-sm ${SHADES[n]}`} aria-hidden />
                                <dt className="flex-1 text-slate-600 dark:text-slate-300">{label}</dt>
                                <dd className={`tabular-nums ${n >= 3 && totals[key] > 0 ? 'font-semibold text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}>{money(totals[key])}</dd>
                            </div>
                        ))}
                    </dl>
                </>
            ) : (
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Nothing outstanding.</p>
            )}
        </div>
    );
}

/** Money owed to and by the company, by how late it is. */
export default function AgingCard({ aging }) {
    return (
        <Card title="Aging" description="Open balances by days past due, ETB">
            <div className="space-y-6">
                <Aging title="Owed by clients" totals={aging.receivable} href="/finance/receivables" />
                <Aging title="Owed to suppliers" totals={aging.payable} href="/finance/payables/aging" />
            </div>
        </Card>
    );
}
