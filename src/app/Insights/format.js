/** How the Insights page writes its numbers. */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '43–24' (an en dash, as the reports write records). */
export const rec = (r) => (r ? `${r.w}–${r.l}` : '–');

/** '64%', or '–' when there is nothing to divide. */
export const pct = (x) => (x === null || x === undefined || Number.isNaN(x) ? '–' : `${Math.round(x * 100)}%`);

/** A record's win rate: '64%'. */
export const recPct = (r) => (r && r.w + r.l ? pct(r.w / (r.w + r.l)) : '–');

/** 'x of n (p%)'. */
export const ofN = (x, n) => (n ? `${x} of ${n} (${pct(x / n)})` : '–');

/** Two decimals: '1.34', or '–'. */
export const dec2 = (x) => (x === null || x === undefined ? '–' : x.toFixed(2));

/** One decimal with a sign: '+1.8', '−1.4'. */
export const signed1 = (x) => {
    if (x === null || x === undefined) return '–';
    const v = Math.round(x * 10) / 10;
    if (v > 0) return `+${v.toFixed(1)}`;
    if (v < 0) return `−${Math.abs(v).toFixed(1)}`;
    return '0.0';
};

/** '2026-12-15' -> 'Dec 15'. */
export const shortDate = (iso) => {
    if (!iso) return '';
    const [, m, d] = iso.split('-').map(Number);
    return `${MONTHS[m - 1]} ${d}`;
};

/** '2026-12-15' -> 'Dec 15, 2026'. */
export const longDate = (iso) => (iso ? `${shortDate(iso)}, ${iso.slice(0, 4)}` : '');

/** '2026-2027' -> '2026–27'. */
export const seasonName = (season) => {
    const [a, b] = String(season).split('-');
    return b ? `${a}–${b.slice(2)}` : String(season);
};

/**
 * A meet as a coach would name it: the tournament, 'Eastern Tech dual',
 * 'Carver and Overlea duals', '6 duals'.
 */
export const meetName = (meet) => {
    if (!meet) return '';
    if (meet.kind === 'tournament') return meet.name;
    const o = meet.opponents;
    if (o.length === 1) return `${o[0]} dual`;
    if (o.length === 2) return `${o[0]} and ${o[1]} duals`;
    return `${o.length} duals`;
};

/** The full list of opponents, for a tooltip. */
export const meetTitle = (meet) =>
    meet && meet.kind === 'duals' ? meet.opponents.join(', ') : meet?.name || '';

/** '9:41 AM'. */
export const clock = (date) =>
    date ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
