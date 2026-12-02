const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const number = (value) => whole.format(Number(value) || 0);

/** Exact amount, for tables and documents. */
export const money = (value) => cents.format(Number(value) || 0);

/** Short amount with its currency, for headline figures: ETB 1.2M. */
export const shortMoney = (value) => `${Number(value) < 0 ? '−' : ''}ETB ${compact.format(Math.abs(Number(value) || 0))}`;

export const compactNumber = (value) => compact.format(Number(value) || 0);

export const percent = (part, whole_) => (Number(whole_) > 0 ? Math.round((Number(part) / Number(whole_)) * 100) : 0);

export function timeAgo(iso, now = Date.now()) {
    const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
    const days = Math.round(minutes / (60 * 24));
    return days === 1 ? 'yesterday' : `${days} days ago`;
}

/**
 * Change since last month for a StatTile chip, from month-end values (oldest first).
 * `rising` says what an increase means for the business: 'good', 'bad' or 'warn'.
 */
export function monthChange(series, rising = 'good') {
    if (!Array.isArray(series) || series.length < 2) return undefined;
    const delta = Number(series[series.length - 1]) - Number(series[series.length - 2]);
    if (Math.abs(delta) < 0.5) return { label: 'No change', tone: 'neutral' };
    const opposite = { good: 'bad', bad: 'good', warn: 'good' }[rising] ?? 'neutral';

    return { label: `${delta > 0 ? '▲' : '▼'} ${shortMoney(Math.abs(delta)).replace('ETB ', '')}`, tone: delta > 0 ? rising : opposite };
}
