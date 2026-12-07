/**
 * Whether a recorded bout was a boys' bout or a girls' bout.
 *
 * The bout lists don't carry this, so it is worked out from what they do:
 *
 * - From 2026-2027 on, scoresheets use the two weight ladders. A weight only
 *   the girls have is a girls' bout, one only the boys have is a boys' bout.
 *   120 and 190 are on both: a dual bout follows the rest of its dual, and a
 *   tournament bout is a girls' bout when that wrestler also wrestled a
 *   girls-only weight that season.
 * - Earlier seasons were entered before the ladders. A girls' bout is one
 *   wrestled by that season's girls, listed below, at a weight on the girls'
 *   ladder. A girl who filled in on the boys' lineup did so at a boys' weight,
 *   and that bout counts as a boys' bout.
 * - Everybody else's bouts in those seasons are boys' bouts.
 */
import {
    GIRLS_WEIGHT_CLASSES,
    WEIGHT_CLASSES,
} from '../LiveScoresheet/scoring/liveBout';

export const DIVISION_COMBINED = 'combined';
export const DIVISION_BOYS = 'boys';
export const DIVISION_GIRLS = 'girls';

/** The first season whose weights say which ladder a bout was on. */
const FIRST_LADDER_SEASON = '2026-2027';

/** Seasons before the ladders: the girls, by wrestler id. */
const GIRLS_BY_SEASON = {
    '2021-2022': new Set([13]), // Alison K
    '2022-2023': new Set([13]), // Alison K
    '2025-2026': new Set([
        86, // Michelle S
        87, // Ryleigh D
        88, // Avery P
        89, // Hazel H
        90, // Sofia J
        92, // Mone B
    ]),
};

const isGirlsOnlyWeight = (weight) =>
    GIRLS_WEIGHT_CLASSES.includes(Number(weight)) &&
    !WEIGHT_CLASSES.includes(Number(weight));

const isBoysOnlyWeight = (weight) =>
    WEIGHT_CLASSES.includes(Number(weight)) &&
    !GIRLS_WEIGHT_CLASSES.includes(Number(weight));

const usesLadders = (season) => Boolean(season) && season >= FIRST_LADDER_SEASON;

/**
 * A function that names the division of any bout in `regularSeason` (duals)
 * or `individual` (tournament and postseason bouts). Pass every bout the
 * page shows, so a 120 or 190 bout can be judged by the others around it.
 */
export function boutDivisionClassifier(regularSeason = [], individual = []) {
    const girlsDuals = new Set();
    regularSeason.forEach((match) => {
        if (usesLadders(match.season) && isGirlsOnlyWeight(match.weight_class)) {
            girlsDuals.add(match.team_match_id);
        }
    });

    const girlsInSeason = new Set();
    [...regularSeason, ...individual].forEach((match) => {
        if (usesLadders(match.season) && isGirlsOnlyWeight(match.weight_class)) {
            girlsInSeason.add(`${match.wrestler_id}|${match.season}`);
        }
    });

    const individualSet = new Set(individual);

    return (match) => {
        if (!usesLadders(match.season)) {
            const girls = GIRLS_BY_SEASON[match.season];
            return girls &&
                girls.has(match.wrestler_id) &&
                GIRLS_WEIGHT_CLASSES.includes(Number(match.weight_class))
                ? DIVISION_GIRLS
                : DIVISION_BOYS;
        }
        if (isGirlsOnlyWeight(match.weight_class)) return DIVISION_GIRLS;
        if (isBoysOnlyWeight(match.weight_class)) return DIVISION_BOYS;
        if (!individualSet.has(match)) {
            return girlsDuals.has(match.team_match_id) ? DIVISION_GIRLS : DIVISION_BOYS;
        }
        return girlsInSeason.has(`${match.wrestler_id}|${match.season}`)
            ? DIVISION_GIRLS
            : DIVISION_BOYS;
    };
}

/** The bouts of one division; `combined` keeps them all. */
export function inDivision(matches, division, divisionOf) {
    if (division !== DIVISION_BOYS && division !== DIVISION_GIRLS) return matches;
    return matches.filter((match) => divisionOf(match) === division);
}
