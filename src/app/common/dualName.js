/**
 * How a dual is named wherever two of them could be confused.
 *
 * A boys' and a girls' dual against the same school on the same day are both
 * real, and so are varsity and JV. The name carries the division always, and
 * JV only when it is JV: 'Carver (Girls)', 'Carver (Boys JV)'.
 *
 * Team matches from the API say 'Boys' / 'Girls' and 'Varsity' / 'JV'; drafts
 * say 'boys' / 'girls' and 'varsity' / 'jv'. Either works here. A dual with no
 * division at all is named as it always was.
 */

const DIVISION_LABELS = { boys: 'Boys', girls: 'Girls' };

export const isJV = (level) => String(level || '').toLowerCase() === 'jv';

/** 'Girls', 'Boys JV', or '' when the dual has no division to show. */
export function dualKindLabel(division, level) {
    const label = DIVISION_LABELS[String(division || '').toLowerCase()];
    if (!label) return isJV(level) ? 'JV' : '';
    return isJV(level) ? `${label} JV` : label;
}

export function dualName(opponent, division, level) {
    const kind = dualKindLabel(division, level);
    return kind ? `${opponent} (${kind})` : opponent;
}

/** A team match row from the API. */
export const teamMatchName = (match) => dualName(match.opponent_school, match.division, match.level);
