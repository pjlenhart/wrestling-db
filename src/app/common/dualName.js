/**
 * How a dual is named: the school, tagged when it is not boys varsity.
 *
 * A boys' and a girls' dual against the same school on the same day are both
 * real, and so are varsity and JV. The API records a dual under its tagged
 * name -- 'Carver (Girls)', 'Carver (JV)', plain 'Carver' for boys varsity --
 * so team matches arrive already named. This names a draft the same way
 * before it is submitted. There is no girls' JV.
 */

const TAG = /^(.*?)\s*\((girls|jv)\)\s*$/i;

/** The school without its tag. */
export const untagged = (name) => {
    const match = TAG.exec(String(name || ''));
    return match ? match[1].trim() : String(name || '');
};

/** The tag a name already carries: { division, level }, each null when absent. */
export const tagOf = (name) => {
    const match = TAG.exec(String(name || ''));
    const tag = match ? match[2].toLowerCase() : '';
    return { division: tag === 'girls' ? 'girls' : null, level: tag === 'jv' ? 'jv' : null };
};

/** A name that already carries its tag comes back as it is. */
export function dualName(opponent, division, level) {
    const tag = tagOf(opponent);
    const school = untagged(opponent);
    if (String(division || tag.division || '').toLowerCase() === 'girls') return `${school} (Girls)`;
    if (String(level || tag.level || '').toLowerCase() === 'jv') return `${school} (JV)`;
    return school;
}
