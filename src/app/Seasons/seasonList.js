/**
 * The seasons the Seasons page has a card for.
 *
 * A season runs November through March and is named for both years it spans
 * -- the same rule the API uses to label every bout. A new season's card
 * appears on November 1, so nobody has to remember to add it.
 */

/** The first season on record. */
export const FIRST_SEASON_START = 2021;

/** The start year of the latest season to have begun by `today`. */
export function currentSeasonStart(today = new Date()) {
    return today.getMonth() >= 10 ? today.getFullYear() : today.getFullYear() - 1;
}

export const seasonLabel = (start) => `${start}-${start + 1}`;

/** Newest first: the current season, then each one before it back to the first. */
export function seasonLabels(today = new Date()) {
    const labels = [];
    for (let start = currentSeasonStart(today); start >= FIRST_SEASON_START; start -= 1) {
        labels.push(seasonLabel(start));
    }
    return labels;
}
