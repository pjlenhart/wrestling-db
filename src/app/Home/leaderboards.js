/**
 * The season leaderboards on the Home page, worked out from the bout lists.
 *
 * Career stats give one line per wrestler per season, with no split between
 * boys and girls or varsity and JV. So the boards are built from the bouts
 * themselves: every bout counts toward the board of the team it was wrestled
 * for. A varsity wrestler's JV bouts go on the JV board, and a girl who filled
 * in on the boys' lineup counts that bout as a boys' bout (boutDivision.js).
 *
 * Records are the official ones, the same as the rest of the site: a forfeit
 * win is a win.
 */
import { boutDivisionClassifier, DIVISION_GIRLS } from '../Seasons/boutDivision';
import { tagOf } from '../common/dualName';

export const BOARD_SIZE = 5;

const JV_TOURNAMENT = /\bJV\b/i;

const isWin = (match) => match.match_result === 'Win';
const methodOf = (match) => match.match_stats?.method_of_result;

/**
 * How good a record is, from 0 to 1, allowing for how many bouts it took.
 *
 * Plain winning percentage puts a 2-0 wrestler above an 11-1 one, and plain
 * wins puts a 12-10 wrestler above an undefeated 8-0. This is the lower end
 * of the range the wrestler's true win rate probably falls in (the Wilson
 * score interval, at 95%): the more bouts behind a record, the closer the
 * score sits to the actual percentage. So 11-1 (0.65) ranks above 2-0 (0.34),
 * 8-0 (0.68) above 11-1, and 20-5 (0.61) below both.
 */
export function recordScore(wins, losses) {
    const n = wins + losses;
    if (n === 0) return 0;
    const z = 1.96;
    const p = wins / n;
    const z2 = z * z;
    return (
        (p + z2 / (2 * n) - z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) /
        (1 + z2 / n)
    );
}

/** Best first: score, then more wins, then fewer losses, then name. */
export function compareRecords(a, b) {
    return (
        recordScore(b.wins, b.losses) - recordScore(a.wins, a.losses) ||
        b.wins - a.wins ||
        a.losses - b.losses ||
        a.name.localeCompare(b.name)
    );
}

/** Most pins first, then the better record, then name. */
export function comparePins(a, b) {
    return b.pins - a.pins || compareRecords(a, b);
}

/**
 * Which board a bout belongs to: 'girls', 'jv' or 'varsity'.
 *
 * A JV dual is recorded against a tagged school ('Dundalk (JV)'); a JV
 * tournament says so in its name ('BCPS JV Invitational'). There is no
 * girls' JV, so a girls' bout is always on the girls' board.
 */
export function boardClassifier(regularSeason = [], individual = [], teamMatches = []) {
    const divisionOf = boutDivisionClassifier(regularSeason, individual);
    const jvDuals = new Set(
        teamMatches
            .filter((t) => tagOf(t.opponent_school).level === 'jv')
            .map((t) => t.team_match_id),
    );
    const individualSet = new Set(individual);

    return (match) => {
        if (divisionOf(match) === DIVISION_GIRLS) return 'girls';
        const jv = individualSet.has(match)
            ? JV_TOURNAMENT.test(match.match_stats?.tournament || '')
            : jvDuals.has(match.team_match_id);
        return jv ? 'jv' : 'varsity';
    };
}

/** One line per wrestler: { id, name, wins, losses, pins }. */
function tally(matches) {
    const byWrestler = new Map();
    matches.forEach((match) => {
        const key = match.wrestler_id ?? match.wrestler_name;
        if (!byWrestler.has(key)) {
            byWrestler.set(key, { id: key, name: match.wrestler_name, wins: 0, losses: 0, pins: 0 });
        }
        const line = byWrestler.get(key);
        if (isWin(match)) {
            line.wins += 1;
            if (methodOf(match) === 'Pin') line.pins += 1;
        } else if (match.match_result === 'Loss') {
            line.losses += 1;
        }
    });
    return [...byWrestler.values()];
}

/**
 * The season's boards.
 *
 * Pin leaders are by gender across varsity and JV, as boys and girls. Best
 * records are by team: varsity boys, JV, girls. A wrestler needs a win to be
 * on a records board and a pin to be on a pin board.
 */
export function seasonBoards({ regularSeason = [], individual = [], teamMatches = [], season }) {
    const inSeason = (match) => match.season === season;
    const duals = regularSeason.filter(inSeason);
    const tournaments = individual.filter(inSeason);
    const boardOf = boardClassifier(duals, tournaments, teamMatches);
    const bouts = [...duals, ...tournaments];

    const on = (...boards) => bouts.filter((match) => boards.includes(boardOf(match)));
    const pinLeaders = (matches) =>
        tally(matches).filter((w) => w.pins > 0).sort(comparePins).slice(0, BOARD_SIZE);
    const bestRecords = (matches) =>
        tally(matches).filter((w) => w.wins > 0).sort(compareRecords).slice(0, BOARD_SIZE);

    return {
        boysPins: pinLeaders(on('varsity', 'jv')),
        girlsPins: pinLeaders(on('girls')),
        varsityRecords: bestRecords(on('varsity')),
        jvRecords: bestRecords(on('jv')),
        girlsRecords: bestRecords(on('girls')),
    };
}
