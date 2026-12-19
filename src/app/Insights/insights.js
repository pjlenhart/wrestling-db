/**
 * The Insights page's numbers, worked out in the browser from the season's
 * bouts and the scoresheet events behind them, so the page is current as soon
 * as a sheet is recorded.
 *
 * This is the staff report's analysis (HighSchool/reports/tools) moved onto
 * the site, and it counts the same way:
 *
 * - Bouts go to Varsity Boys, Girls or JV Boys exactly as the Home
 *   leaderboards place them (boardClassifier).
 * - "Wrestled" bouts leave out forfeits and byes. Records that say "all
 *   bouts" are the official ones, forfeit wins included.
 * - Scoring order comes from each bout's scoresheet events. Penalty points are
 *   skipped when asking who scored first.
 * - Period starts are deduced, since scoresheets don't record choices: a
 *   2nd or 3rd period's first score says where it started (T3 neutral; E1 or
 *   R2 means the scorer started bottom; near fall means the scorer was on top).
 *
 * Kept free of React so it can be tested on its own.
 */
import { boardClassifier } from '../Home/leaderboards';
import { tagOf, untagged } from '../common/dualName';
import { dec2, pct, rec } from './format';

/** The team match every tournament and postseason bout hangs off. */
const PLACEHOLDER_TEAM_MATCH = 24;

export const TEAM_IDS = ['varsity', 'girls', 'jv'];

/**
 * Weight groups. A bout goes in the first group whose top weight it's at or
 * under, so a tournament's odd weight still lands somewhere. `range` is the
 * ladder weights the group covers, for the legend.
 */
const BOYS_BANDS = [
    { id: 'light', label: 'Lightweights', range: '106–132', hi: 132 },
    { id: 'middle', label: 'Middleweights', range: '138–165', hi: 165 },
    { id: 'heavy', label: 'Heavyweights', range: '175–285', hi: Infinity },
];
const GIRLS_BANDS = [
    { id: 'light', label: 'Lightweights', range: '100–120', hi: 120 },
    { id: 'middle', label: 'Middleweights', range: '125–145', hi: 145 },
    { id: 'heavy', label: 'Heavyweights', range: '155–235', hi: Infinity },
];

export const WEIGHT_GROUPS = { boys: BOYS_BANDS, girls: GIRLS_BANDS };

/** `leaders` names the leader boards: Kings of Defense, Queens of Offense. */
export const TEAMS = {
    varsity: { id: 'varsity', label: 'Varsity Boys', short: 'Varsity', minBouts: 3, bands: BOYS_BANDS, leaders: 'Kings' },
    girls: { id: 'girls', label: 'Girls', short: 'Girls', minBouts: 3, bands: GIRLS_BANDS, leaders: 'Queens' },
    jv: { id: 'jv', label: 'JV Boys', short: 'JV', minBouts: 2, bands: BOYS_BANDS, leaders: 'Kings' },
};

const POINTS = { T3: 3, E1: 1, R2: 2, N2: 2, N3: 3, N4: 4, P1: 1, P2: 2 };
const PENALTY = new Set(['P1', 'P2']);
const NEAR_FALL = new Set(['N2', 'N3', 'N4']);
const FINISH = new Set(['Pin', 'DQ', 'Def']);
const NOT_WRESTLED = new Set(['Forfeit', 'Bye']);
const PERIODS = { '1st': 1, '2nd': 2, '3rd': 3 };

const num = (value) => Number(value) || 0;
const stat = (bout, key) => num(bout.stats[key]);

// ---------------------------------------------------------------------------
// Records and small helpers
// ---------------------------------------------------------------------------

/** { w, l } for a list of bouts. */
export function record(bouts) {
    const w = bouts.filter((b) => b.result === 'Win').length;
    return { w, l: bouts.length - w };
}

export const winPct = ({ w, l }) => (w + l ? w / (w + l) : null);

const isPinnedFirst = (b) => b.result === 'Loss' && b.method === 'Pin' && b.period === 1;
const scoring = (events) => events.filter((e) => !PENALTY.has(e.token));
const pointsOf = (e) => POINTS[e.token] || 0;
export const wrestled = (bouts) => bouts.filter((b) => b.wrestled);
const withEvents = (bouts) => bouts.filter((b) => b.wrestled && b.events.length);

const groupBy = (items, keyOf) => {
    const out = new Map();
    items.forEach((item) => {
        const key = keyOf(item);
        if (!out.has(key)) out.set(key, []);
        out.get(key).push(item);
    });
    return out;
};

// ---------------------------------------------------------------------------
// Building the bouts
// ---------------------------------------------------------------------------

/** A sheet's bout, trimmed to what the analysis reads. */
export function trimSheet(sheet) {
    const bouts = typeof sheet.bouts === 'string' ? JSON.parse(sheet.bouts) : sheet.bouts || [];
    return {
        id: sheet.scoresheet_id,
        kind: sheet.kind,
        bouts: bouts.map((b) => ({
            weight: num(b.weight),
            matchId: b.matchId ?? null,
            events: (b.events || []).map((e) => ({
                side: e.side,
                token: e.token,
                period: num(e.period),
            })),
        })),
    };
}

/** The scoresheet bout behind a recorded bout, or null. */
function sheetBout(match, sheet, isTournament) {
    if (!sheet) return null;
    if (isTournament) {
        return (
            sheet.bouts.find((b) => b.matchId != null && b.matchId === match.match_id) ||
            sheet.bouts[0] ||
            null
        );
    }
    return sheet.bouts.find((b) => b.weight === num(match.weight_class)) || null;
}

const dateOf = (value) => String(value || '').slice(0, 10);

/** The team a dual belongs to, from its tagged name. */
export function dualTeam(teamMatch) {
    const tag = tagOf(teamMatch.opponent_school);
    if (tag.division === 'girls') return 'girls';
    if (tag.level === 'jv') return 'jv';
    return 'varsity';
}

/**
 * One season's bouts, each tagged with its team and carrying its scoresheet
 * events. `sheets` maps scoresheet id to trimSheet() output.
 */
export function buildBouts({ regularSeason = [], individual = [], teamMatches = [], sheets = {}, season }) {
    const inSeason = (m) => m.season === season;
    const duals = regularSeason.filter(inSeason);
    const tournaments = individual.filter(inSeason);
    const boardOf = boardClassifier(duals, tournaments, teamMatches);
    const tmById = new Map(teamMatches.map((t) => [t.team_match_id, t]));

    const make = (match, isTournament) => {
        const stats = match.match_stats || {};
        const sheet = sheetBout(match, sheets[match.scoresheet_id], isTournament);
        const teamMatch = tmById.get(match.team_match_id);
        const method = stats.method_of_result || null;
        const date = dateOf(match.match_date);
        const opponent = !isTournament && teamMatch ? untagged(teamMatch.opponent_school) : null;
        const oppSchool = match.school_name ? untagged(match.school_name) : null;
        return {
            id: match.match_id ?? match.id,
            wrestlerId: match.wrestler_id,
            name: match.wrestler_name,
            weight: num(match.weight_class),
            date,
            season: match.season,
            result: match.match_result,
            method,
            period: PERIODS[stats.period] || null,
            wrestled: !NOT_WRESTLED.has(method),
            hasBreakdown: Boolean(stats.has_breakdown),
            pointsFor: num(stats.total_points_for ?? stats.points_for),
            pointsAgainst: num(stats.total_points_against ?? stats.points_against),
            src: isTournament ? 'tournament' : 'dual',
            team: boardOf(match),
            tournament: isTournament ? stats.tournament || 'Tournament' : null,
            opponent,
            // The wrestler on the other side and their school.
            oppName: match.opponent_name || null,
            oppSchool,
            teamMatchId: match.team_match_id,
            stats,
            events: sheet ? sheet.events : [],
        };
    };

    return [...duals.map((m) => make(m, false)), ...tournaments.map((m) => make(m, true))].sort(
        (a, b) => a.date.localeCompare(b.date) || String(a.name).localeCompare(String(b.name)),
    );
}

/** The season's duals for one team, oldest first. */
export function teamDuals(teamMatches, season, team) {
    return teamMatches
        .filter(
            (t) =>
                t.season === season &&
                t.team_match_id !== PLACEHOLDER_TEAM_MATCH &&
                dualTeam(t) === team,
        )
        .sort((a, b) => dateOf(a.match_date).localeCompare(dateOf(b.match_date)));
}

// ---------------------------------------------------------------------------
// Events: the meets bouts were wrestled at
// ---------------------------------------------------------------------------

/**
 * The meets in a list of bouts, oldest first: one per tournament and one per
 * day of duals. { key, date, kind, name, opponents, bouts }.
 */
export function meets(bouts) {
    const groups = groupBy(bouts, (b) =>
        b.src === 'tournament' ? `t|${b.tournament}` : `d|${b.date}`,
    );
    return [...groups.entries()]
        .map(([key, list]) => {
            const date = list.reduce((min, b) => (b.date < min ? b.date : min), list[0].date);
            if (list[0].src === 'tournament') {
                return { key, date, kind: 'tournament', name: list[0].tournament, opponents: [], bouts: list };
            }
            const opponents = [...new Set(list.map((b) => b.opponent).filter(Boolean))];
            return { key, date, kind: 'duals', name: null, opponents, bouts: list };
        })
        .sort((a, b) => a.date.localeCompare(b.date));
}

// ---------------------------------------------------------------------------
// One team's numbers
// ---------------------------------------------------------------------------

/** Who scored first, penalty points aside: our record each way. */
export function firstScore(bouts) {
    const us = [];
    const them = [];
    withEvents(bouts).forEach((b) => {
        const first = scoring(b.events)[0];
        if (!first) return;
        (first.side === 'ours' ? us : them).push(b);
    });
    return { us: record(us), them: record(them) };
}

/** Scoring totals from the bouts' breakdowns, for and against. */
export function scoringTotals(bouts) {
    const list = wrestled(bouts);
    const pair = (key) => ({
        us: list.reduce((s, b) => s + stat(b, `${key}_for`), 0),
        them: list.reduce((s, b) => s + stat(b, `${key}_against`), 0),
    });
    const pins = (result) =>
        [1, 2, 3].map(
            (p) => list.filter((b) => b.result === result && b.method === 'Pin' && b.period === p).length,
        );
    const td = (b) => [stat(b, 'takedowns_for'), stat(b, 'takedowns_against')];
    return {
        bouts: list.length,
        takedowns: pair('takedowns'),
        nearFall: pair('nearfall_points'),
        escapes: pair('escapes'),
        reversals: pair('reversals'),
        pins: { us: pins('Win'), them: pins('Loss') },
        moreTakedowns: record(list.filter((b) => td(b)[0] > td(b)[1])),
        fewerTakedowns: record(list.filter((b) => td(b)[0] < td(b)[1])),
        noTakedown: record(list.filter((b) => td(b)[0] === 0)),
    };
}

/** How each method of result went, our wins and losses. */
export function methods(bouts) {
    const list = wrestled(bouts);
    const count = (result, method) => list.filter((b) => b.result === result && b.method === method).length;
    const all = ['Pin', 'Tech Fall', 'Major Decision', 'Minor Decision', 'Default', 'DQ'];
    return all
        .map((method) => ({ method, w: count('Win', method), l: count('Loss', method) }))
        .filter((row) => row.w || row.l);
}

/** Bouts decided by one point, newest first. */
export function onePointBouts(bouts) {
    return wrestled(bouts)
        .filter((b) => b.method !== 'Pin' && Math.abs(b.pointsFor - b.pointsAgainst) === 1)
        .sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * 2nd and 3rd periods by where they started, deduced from the period's first
 * score: { top, neutral, bottom }, each { periods, net (per period), w, l, t }.
 */
export function periodStarts(bouts) {
    const acc = {
        top: { periods: 0, points: 0, w: 0, l: 0, t: 0 },
        neutral: { periods: 0, points: 0, w: 0, l: 0, t: 0 },
        bottom: { periods: 0, points: 0, w: 0, l: 0, t: 0 },
    };
    const startOf = (e) => {
        if (e.token === 'T3') return 'neutral';
        if (e.token === 'E1' || e.token === 'R2') return e.side === 'ours' ? 'bottom' : 'top';
        if (NEAR_FALL.has(e.token)) return e.side === 'ours' ? 'top' : 'bottom';
        return null;
    };
    wrestled(bouts).forEach((b) => {
        [2, 3].forEach((p) => {
            const inPeriod = b.events.filter((e) => e.period === p);
            const first = inPeriod.find((e) => !PENALTY.has(e.token) && !FINISH.has(e.token));
            const start = first && startOf(first);
            if (!start) return;
            const net = inPeriod.reduce((s, e) => s + pointsOf(e) * (e.side === 'ours' ? 1 : -1), 0);
            const a = acc[start];
            a.periods += 1;
            a.points += net;
            if (net > 0) a.w += 1;
            else if (net < 0) a.l += 1;
            else a.t += 1;
        });
    });
    Object.values(acc).forEach((a) => {
        a.net = a.periods ? a.points / a.periods : null;
    });
    return acc;
}

/**
 * Our 1st-period pin losses and what came before the fall: { total, straight
 * (the opponent's takedown was the only score), none (no score at all),
 * afterLead (we had scored first and then got caught) }.
 */
export function firstPeriodFalls(bouts) {
    const falls = wrestled(bouts).filter(isPinnedFirst);
    let straight = 0;
    let none = 0;
    let afterLead = 0;
    falls.forEach((b) => {
        if (!b.events.length) return;
        const before = b.events.filter((e) => !FINISH.has(e.token));
        if (!before.length) none += 1;
        else if (before.length === 1 && before[0].side === 'theirs' && before[0].token === 'T3') straight += 1;
        else if (scoring(before)[0]?.side === 'ours') afterLead += 1;
    });
    return { total: falls.length, bouts: wrestled(bouts).length, straight, none, afterLead };
}

/** Points by period and how many bouts reached each period. */
export function periodPoints(bouts) {
    const list = withEvents(bouts);
    return [1, 2, 3].map((p) => {
        let us = 0;
        let them = 0;
        list.forEach((b) =>
            b.events
                .filter((e) => e.period === p)
                .forEach((e) => {
                    if (e.side === 'ours') us += pointsOf(e);
                    else them += pointsOf(e);
                }),
        );
        const reached = wrestled(bouts).filter((b) => (b.period || 3) >= p).length;
        return { period: p, us, them, reached };
    });
}

/**
 * What came next in the same period after a takedown, penalties skipped.
 * `ours` follows our takedowns, `theirs` the opponent's; each has n and
 * counts of pin (the top wrestler pinned), nearFall, out (bottom escaped or
 * reversed), nothing (no more scoring that period) and other.
 */
export function afterTakedown(bouts) {
    const tally = (side) => {
        const out = { n: 0, pin: 0, nearFall: 0, out: 0, nothing: 0, other: 0 };
        withEvents(bouts).forEach((b) => {
            const ev = scoring(b.events);
            ev.forEach((e, i) => {
                if (e.token !== 'T3' || e.side !== side) return;
                out.n += 1;
                const next = ev[i + 1] && ev[i + 1].period === e.period ? ev[i + 1] : null;
                if (!next) out.nothing += 1;
                else if (next.side === side && next.token === 'Pin') out.pin += 1;
                else if (next.side === side && NEAR_FALL.has(next.token)) out.nearFall += 1;
                else if (next.side !== side && (next.token === 'E1' || next.token === 'R2')) out.out += 1;
                else out.other += 1;
            });
        });
        return out;
    };
    return { ours: tally('ours'), theirs: tally('theirs') };
}

/** Results that end a bout before the 3rd period is over. */
const ENDS_EARLY = new Set(['Pin', 'Tech Fall', 'Default', 'DQ']);

/**
 * Regulation periods won, lost and tied, overall and period by period, and
 * the record after winning, tying or losing the 1st. A period goes to
 * whoever outscored the other in it; the period a bout ends in early (fall,
 * tech fall, default, DQ) goes to the bout's winner, and a period with no
 * score, or an even one, is tied. Overtime isn't counted.
 * Returns { won, lost, tied, byPeriod: [{ period, won, lost, tied }],
 * first: { won, tied, lost } records }.
 */
export function periodsWon(bouts) {
    const byPeriod = [1, 2, 3].map((period) => ({ period, won: 0, lost: 0, tied: 0 }));
    const first = { won: [], tied: [], lost: [] };
    withEvents(bouts).forEach((b) => {
        const last = ENDS_EARLY.has(b.method) && b.period ? b.period : 3;
        for (let p = 1; p <= last; p += 1) {
            let net = b.events
                .filter((e) => e.period === p)
                .reduce((sum, e) => sum + pointsOf(e) * (e.side === 'ours' ? 1 : -1), 0);
            if (p === last && ENDS_EARLY.has(b.method)) net = b.result === 'Win' ? 1 : -1;
            const outcome = net > 0 ? 'won' : net < 0 ? 'lost' : 'tied';
            byPeriod[p - 1][outcome] += 1;
            if (p === 1) first[outcome].push(b);
        }
    });
    const total = (key) => byPeriod.reduce((sum, row) => sum + row[key], 0);
    return {
        won: total('won'),
        lost: total('lost'),
        tied: total('tied'),
        byPeriod,
        first: { won: record(first.won), tied: record(first.tied), lost: record(first.lost) },
    };
}

/**
 * Leads and deficits: bouts we led at some point and lost, bouts we trailed
 * and won, and how bouts that reached the 2nd period went by the score after
 * the 1st.
 */
export function leads(bouts) {
    const ledAndLost = [];
    const ledAny = [];
    const cameBack = [];
    const afterFirst = { ahead: [], tied: [], behind: [] };
    withEvents(bouts).forEach((b) => {
        let us = 0;
        let them = 0;
        let led = false;
        let trailed = false;
        let endOfFirst = null;
        b.events.forEach((e) => {
            if (e.period !== 1 && endOfFirst === null) endOfFirst = us - them;
            if (e.side === 'ours') us += pointsOf(e);
            else them += pointsOf(e);
            led = led || us > them;
            trailed = trailed || them > us;
        });
        if (led) ledAny.push(b);
        if (led && b.result === 'Loss') ledAndLost.push(b);
        if (trailed && b.result === 'Win') cameBack.push(b);
        if (endOfFirst !== null) {
            afterFirst[endOfFirst > 0 ? 'ahead' : endOfFirst < 0 ? 'behind' : 'tied'].push(b);
        }
    });
    const lostBy = groupBy(ledAndLost, (b) => b.method);
    return {
        ledAndLost: ledAndLost.length,
        ledAndLostBy: [...lostBy.entries()].map(([method, list]) => ({ method, n: list.length })),
        ledAndLostBouts: ledAndLost,
        led: ledAny.length,
        cameBack: cameBack.length,
        afterFirst: {
            ahead: record(afterFirst.ahead),
            tied: record(afterFirst.tied),
            behind: record(afterFirst.behind),
        },
    };
}

/** Our share of the match points scored in a list of bouts: { us, them, share }. */
export function pointShare(bouts) {
    const list = wrestled(bouts);
    const us = list.reduce((s, b) => s + b.pointsFor, 0);
    const them = list.reduce((s, b) => s + b.pointsAgainst, 0);
    return { us, them, share: us + them ? us / (us + them) : null };
}

/** The weight group a bout belongs in. */
const bandOf = (bands, weight) => bands.find((band) => weight <= band.hi) || bands[bands.length - 1];

/** Wrestled record, wrestlers, pins and point share by weight group. */
export function weightBands(bouts, bands) {
    const list = wrestled(bouts);
    return bands.map((band) => {
        const rows = list.filter((b) => bandOf(bands, b.weight) === band);
        return {
            id: band.id,
            label: band.label,
            range: band.range,
            ...record(rows),
            wrestlers: new Set(rows.map((b) => b.wrestlerId)).size,
            pins: rows.filter((b) => b.result === 'Win' && b.method === 'Pin').length,
            points: pointShare(rows),
        };
    });
}

/**
 * Returning wrestlers (a wrestled bout on the site in an earlier season)
 * against first-years. `priorIds` is the set of wrestler ids with one.
 */
export function experience(bouts, priorIds) {
    const list = wrestled(bouts);
    const row = (label, rows) => ({
        label,
        wrestlers: new Set(rows.map((b) => b.wrestlerId)).size,
        ...record(rows),
        pinnedFirst: rows.filter(isPinnedFirst).length,
        bouts: rows.length,
    });
    return [
        row('Returning', list.filter((b) => priorIds.has(b.wrestlerId))),
        row('First-year', list.filter((b) => !priorIds.has(b.wrestlerId))),
    ];
}

/** Wrestler ids with a wrestled bout in a season before `season`. */
export function priorWrestlers(regularSeason = [], individual = [], season) {
    const ids = new Set();
    [...regularSeason, ...individual].forEach((m) => {
        if (!m.season || m.season >= season) return;
        if (NOT_WRESTLED.has(m.match_stats?.method_of_result)) return;
        ids.add(m.wrestler_id);
    });
    return ids;
}

/**
 * One line per wrestler with at least `min` wrestled bouts, best record
 * first: weights, record, pins, takedowns for and against, pinned in the 1st,
 * point share.
 */
export function wrestlerLines(bouts, min) {
    const byWrestler = groupBy(wrestled(bouts), (b) => b.wrestlerId ?? b.name);
    return [...byWrestler.values()]
        .filter((list) => list.length >= min)
        .map((list) => {
            const r = record(list);
            return {
                id: list[0].wrestlerId,
                name: list[0].name,
                weights: [...new Set(list.map((b) => b.weight))].sort((a, b) => a - b),
                ...r,
                pins: list.filter((b) => b.result === 'Win' && b.method === 'Pin').length,
                tdFor: list.reduce((s, b) => s + stat(b, 'takedowns_for'), 0),
                tdAgainst: list.reduce((s, b) => s + stat(b, 'takedowns_against'), 0),
                pinnedFirst: list.filter(isPinnedFirst).length,
                points: pointShare(list),
            };
        })
        .sort((a, b) => b.w - a.w || a.l - b.l || a.name.localeCompare(b.name));
}

/** Each meet's wrestled record, 1st-period falls, takedowns and point share, oldest first. */
export function meetLines(bouts) {
    return meets(wrestled(bouts)).map((m) => ({
        ...m,
        ...record(m.bouts),
        pinnedFirst: m.bouts.filter(isPinnedFirst).length,
        tdFor: m.bouts.reduce((s, b) => s + stat(b, 'takedowns_for'), 0),
        tdAgainst: m.bouts.reduce((s, b) => s + stat(b, 'takedowns_against'), 0),
        points: pointShare(m.bouts),
    }));
}

// ---------------------------------------------------------------------------
// Leaders: who's best on defense and on offense
// ---------------------------------------------------------------------------

/** A wrestler needs this many periods on the mat to be ranked by a rate of takedowns given up. */
export const LEADER_MIN_PERIODS = 6;

const BONUS = new Set(['Pin', 'Tech Fall', 'Major Decision']);

/**
 * Periods a bout put a wrestler on the mat: the period it ended in when it
 * ended early (the last one counted whole), otherwise all three. Overtime
 * isn't counted.
 */
const periodsOnMat = (b) => (ENDS_EARLY.has(b.method) && b.period ? b.period : 3);

const bouts1 = (n) => `${n} bout${n === 1 ? '' : 's'}`;
const periods1 = (n) => `${n} period${n === 1 ? '' : 's'}`;
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const count = (n) => NUMBER_WORDS[n] || String(n);
const listNames = (names) =>
    names.length < 3 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
/** An opponent as the page names them: 'J. Fufezan-Seck (Carver)'. */
const opponentLabel = (o) => (o.school ? `${o.name} (${o.school})` : o.name);

/**
 * One line per wrestler with at least `min` wrestled bouts that have a
 * breakdown (a bout without one has no scoring to count): periods on the
 * mat, takedowns and near fall each way, times pinned, first takedowns, the
 * current run of bonus wins, and the opponents who took them down.
 */
export function leaderLines(bouts, min) {
    const list = wrestled(bouts).filter((b) => b.hasBreakdown);
    const byWrestler = groupBy(list, (b) => b.wrestlerId ?? b.name);
    return [...byWrestler.values()]
        .filter((mine) => mine.length >= min)
        .map((mine) => {
            const inOrder = [...mine].sort((a, b) => a.date.localeCompare(b.date) || num(a.id) - num(b.id));
            const sum = (key) => mine.reduce((s, b) => s + stat(b, key), 0);
            let bonusStreak = 0;
            for (let i = inOrder.length - 1; i >= 0; i -= 1) {
                const b = inOrder[i];
                if (b.result !== 'Win' || !BONUS.has(b.method)) break;
                bonusStreak += 1;
            }
            const withTakedown = mine.filter((b) => b.events.some((e) => e.token === 'T3'));
            const takers = new Map();
            mine.forEach((b) => {
                const td = stat(b, 'takedowns_against');
                if (!td || !b.oppName) return;
                const key = `${b.oppName}|${b.oppSchool || ''}`;
                if (!takers.has(key)) takers.set(key, { name: b.oppName, school: b.oppSchool, takedowns: 0, bouts: 0 });
                const t = takers.get(key);
                t.takedowns += td;
                t.bouts += 1;
            });
            return {
                id: mine[0].wrestlerId,
                name: mine[0].name,
                bouts: mine.length,
                ...record(mine),
                periods: mine.reduce((s, b) => s + periodsOnMat(b), 0),
                tdFor: sum('takedowns_for'),
                tdAgainst: sum('takedowns_against'),
                nfFor: sum('nearfall_points_for'),
                nfAgainst: sum('nearfall_points_against'),
                pinned: mine.filter((b) => b.result === 'Loss' && b.method === 'Pin').length,
                firstTd: {
                    bouts: withTakedown.length,
                    ours: withTakedown.filter((b) => b.events.find((e) => e.token === 'T3').side === 'ours').length,
                },
                bonusStreak,
                takers: [...takers.values()].sort((a, b) => b.takedowns - a.takedowns || a.name.localeCompare(b.name)),
            };
        });
}

/**
 * One measure's Leader and Close from rows already ranked best first:
 * everyone tied with the best leads, and Close is the next two. `tied` says
 * whether two rows are level; `value` writes a row's number. Null when no
 * one qualifies.
 */
function podium(id, measure, note, ranked, tied, value) {
    if (!ranked.length) return null;
    const entry = (r) => ({ id: r.id, name: r.name, value: value(r) });
    const leaders = ranked.filter((r) => tied(r, ranked[0]));
    return {
        id,
        measure,
        note,
        leaders: leaders.map(entry),
        close: ranked.slice(leaders.length, leaders.length + 2).map(entry),
    };
}

const byName = (a, b) => a.name.localeCompare(b.name);
/** a/b against c/d without dividing, so equal rates compare equal. */
const cmpRate = (a, b, c, d) => a * d - c * b;

/**
 * Story lines about takedowns given up: a wrestler whose takedowns mostly
 * came from one opponent (3 or more, at least three in four from the same
 * one), and opponents who have taken down more than one of ours (up to two,
 * the most of ours first).
 */
function takedownStories(bouts, lines) {
    const stories = [];
    lines
        .filter((w) => w.tdAgainst >= 3 && w.takers.length && w.takers[0].takedowns * 4 >= w.tdAgainst * 3)
        .sort((a, b) => b.takers[0].takedowns - a.takers[0].takedowns || byName(a, b))
        .forEach((w) => {
            const top = w.takers[0];
            const where = top.bouts === 1 ? ' in one bout' : '';
            if (top.takedowns === w.tdAgainst) {
                stories.push({
                    id: `one-${w.id}`,
                    text: `${w.name}: taken down ${times(w.tdAgainst)}, all by ${opponentLabel(top)}${where}.`,
                });
                return;
            }
            const rest = w.tdAgainst - top.takedowns;
            const otherBouts = w.bouts - top.bouts;
            stories.push({
                id: `one-${w.id}`,
                text: `${w.name}: taken down ${times(w.tdAgainst)}, ${top.takedowns} of them by ${opponentLabel(top)}${where}, and ${times(rest)} in the other ${bouts1(otherBouts)}.`,
            });
        });

    const takers = new Map();
    wrestled(bouts)
        .filter((b) => b.hasBreakdown && b.oppName && stat(b, 'takedowns_against') > 0)
        .forEach((b) => {
            const key = `${b.oppName}|${b.oppSchool || ''}`;
            if (!takers.has(key)) takers.set(key, { name: b.oppName, school: b.oppSchool, ours: new Map() });
            takers.get(key).ours.set(b.wrestlerId ?? b.name, b.name);
        });
    const many = [...takers.values()]
        .filter((t) => t.ours.size > 1)
        .sort((a, b) => b.ours.size - a.ours.size || a.name.localeCompare(b.name));
    many.slice(0, 2).forEach((t) => {
        const names = listNames([...t.ours.values()].sort());
        stories.push({
            id: `many-${t.name}-${t.school}`,
            text:
                many.length === 1
                    ? `${opponentLabel(t)} is the only opponent to take down more than one of ours: ${names}.`
                    : `${opponentLabel(t)} has taken down ${count(t.ours.size)} of ours: ${names}.`,
        });
    });
    return stories;
}

/**
 * The leader boards for one team, from wrestlers with at least `min`
 * wrestled bouts. Returns { defense, offense, stories, min }: defense and
 * offense are lists of { id, measure, note, leaders, close }, where leaders
 * and close are { id, name, value }; a measure no one qualifies for is left
 * out. Escapes aren't held against anyone, since some are cut on purpose.
 */
export function leaderBoards(bouts, min) {
    const lines = leaderLines(bouts, min);
    const onMat = (r) => `${bouts1(r.bouts)}, ${periods1(r.periods)}`;
    const mostPeriods = (a, b) => b.periods - a.periods || b.bouts - a.bouts || byName(a, b);
    const samePeriods = (a, b) => a.periods === b.periods && a.bouts === b.bouts;

    const defense = [
        podium(
            'never-taken-down',
            'Never taken down',
            'Most time on the mat first',
            lines.filter((r) => r.tdAgainst === 0).sort(mostPeriods),
            samePeriods,
            onMat,
        ),
        podium(
            'takedowns-given-up',
            'Takedowns given up per 3 periods',
            `${LEADER_MIN_PERIODS} or more periods on the mat`,
            lines
                .filter((r) => r.periods >= LEADER_MIN_PERIODS)
                .sort(
                    (a, b) =>
                        cmpRate(a.tdAgainst, a.periods, b.tdAgainst, b.periods) ||
                        b.periods - a.periods ||
                        byName(a, b),
                ),
            (a, b) => cmpRate(a.tdAgainst, a.periods, b.tdAgainst, b.periods) === 0,
            (r) => `${dec2((r.tdAgainst / r.periods) * 3)} (${r.tdAgainst} in ${periods1(r.periods)})`,
        ),
        podium(
            'never-turned',
            'Never turned',
            'No near fall given up and never pinned',
            lines.filter((r) => r.nfAgainst === 0 && r.pinned === 0).sort(mostPeriods),
            samePeriods,
            onMat,
        ),
    ].filter(Boolean);

    const offense = [
        podium(
            'takedowns',
            'Most takedowns',
            null,
            lines.filter((r) => r.tdFor > 0).sort((a, b) => b.tdFor - a.tdFor || a.bouts - b.bouts || byName(a, b)),
            (a, b) => a.tdFor === b.tdFor && a.bouts === b.bouts,
            (r) => `${r.tdFor} in ${bouts1(r.bouts)}`,
        ),
        podium(
            'takedowns-per-bout',
            'Takedowns per bout',
            null,
            lines
                .filter((r) => r.tdFor > 0)
                .sort((a, b) => cmpRate(b.tdFor, b.bouts, a.tdFor, a.bouts) || b.bouts - a.bouts || byName(a, b)),
            (a, b) => cmpRate(a.tdFor, a.bouts, b.tdFor, b.bouts) === 0,
            (r) => `${(r.tdFor / r.bouts).toFixed(1)} (${r.tdFor} in ${bouts1(r.bouts)})`,
        ),
        podium(
            'near-fall',
            'Most near-fall points',
            null,
            lines.filter((r) => r.nfFor > 0).sort((a, b) => b.nfFor - a.nfFor || a.bouts - b.bouts || byName(a, b)),
            (a, b) => a.nfFor === b.nfFor && a.bouts === b.bouts,
            (r) => `${r.nfFor} in ${bouts1(r.bouts)}`,
        ),
        podium(
            'first-takedown',
            'First takedown',
            `Of bouts with a takedown, ${min} or more`,
            lines
                .filter((r) => r.firstTd.bouts >= min && r.firstTd.ours > 0)
                .sort(
                    (a, b) =>
                        cmpRate(b.firstTd.ours, b.firstTd.bouts, a.firstTd.ours, a.firstTd.bouts) ||
                        b.firstTd.ours - a.firstTd.ours ||
                        byName(a, b),
                ),
            (a, b) => a.firstTd.ours === b.firstTd.ours && a.firstTd.bouts === b.firstTd.bouts,
            (r) => `${r.firstTd.ours} of ${r.firstTd.bouts} (${pct(r.firstTd.ours / r.firstTd.bouts)})`,
        ),
        podium(
            'bonus-streak',
            'Bonus wins in a row',
            'Pins, tech falls and majors, as of the latest bout',
            lines.filter((r) => r.bonusStreak >= 2).sort((a, b) => b.bonusStreak - a.bonusStreak || byName(a, b)),
            (a, b) => a.bonusStreak === b.bonusStreak,
            (r) => `${r.bonusStreak} straight`,
        ),
    ].filter(Boolean);

    return { min, defense, offense, stories: takedownStories(bouts, lines) };
}

// ---------------------------------------------------------------------------
// What's working and what to work on
// ---------------------------------------------------------------------------

const share = (a, b) => (a + b ? a / (a + b) : null);

/**
 * Whether 1st-period falls are a real pattern for a team: at least one
 * wrestled bout in five ends with us pinned in the 1st. Below that the page
 * leaves the measure out rather than dwell on it.
 */
export const fallsMatter = (t) => t.falls.bouts > 0 && t.falls.total / t.falls.bouts >= 0.2;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * A team's strengths and the areas to work on, picked by a fixed set of
 * checks on its numbers. Each check that clears its bar adds an item
 * { id, lead, text, score }; score says how far past the bar it is, on
 * roughly one scale (a share's distance from even, doubled), so the strongest
 * show first. Checks need a minimum sample, and anything about
 * escapes we give up on top says some are cut on purpose. Returns
 * { working, work }, at most `limit` each, strongest first.
 */
export function focusAreas(t, limit = 4) {
    const working = [];
    const work = [];
    const s = t.scoring;

    // On our feet: share of the takedowns.
    const td = s.takedowns;
    const tdShare = share(td.us, td.them);
    if (td.us + td.them >= 10) {
        if (tdShare >= 0.55) {
            working.push({
                id: 'feet',
                lead: 'On our feet',
                text: `We get ${pct(tdShare)} of the takedowns (${td.us}–${td.them}) and are ${rec(s.moreTakedowns)} when we get more than the opponent.`,
                score: (tdShare - 0.5) * 2,
            });
        } else if (tdShare < 0.45) {
            work.push({
                id: 'feet',
                lead: 'On our feet',
                text: `Opponents get ${pct(1 - tdShare)} of the takedowns (${td.them} to our ${td.us}), and we're ${rec(s.fewerTakedowns)} when they get more.`,
                score: (0.5 - tdShare) * 2,
            });
        }
    }

    // Bottom: escapes and reversals against the opponent's takedowns, over
    // whole bouts, so getting out from a bottom start counts too; and how
    // often their takedown goes straight to near fall. Pins straight off
    // their takedown only come up for a team where falls are a pattern.
    const theirs = t.afterTakedown.theirs;
    if (td.them >= 10) {
        const outs = s.escapes.us + s.reversals.us;
        const outRate = outs / td.them;
        const nf = theirs.n >= 10 ? theirs.nearFall / theirs.n : null;
        const pinned = theirs.n >= 10 ? theirs.pin / theirs.n : null;
        if (outRate >= 0.75 && (nf === null || nf <= 0.15)) {
            working.push({
                id: 'bottom',
                lead: 'Getting off bottom',
                text: `We escaped or reversed ${outs} times against opponents' ${td.them} takedowns${
                    nf === null ? '' : `, and only ${pct(nf)} of their takedowns go straight to near fall`
                }.`,
                score: outRate - 0.75 + (nf === null ? 0 : 0.15 - nf),
            });
        } else if (outRate < 0.6) {
            const falls = fallsMatter(t) && pinned !== null;
            work.push({
                id: 'bottom',
                lead: 'Getting off bottom',
                text: `We escaped or reversed only ${outs} times against opponents' ${td.them} takedowns.${
                    falls ? ` ${pct(pinned)} of their takedowns end with us pinned before we score.` : ''
                }`,
                score: 0.6 - outRate + (falls ? pinned / 2 : 0),
            });
        }
    }

    // Top: what comes next after our takedown.
    const ours = t.afterTakedown.ours;
    if (ours.n >= 10) {
        const turn = (ours.pin + ours.nearFall) / ours.n;
        const out = ours.out / ours.n;
        if (turn >= 0.45) {
            working.push({
                id: 'top',
                lead: 'On top',
                text: `${pct(turn)} of our takedowns go straight to near fall or a pin (${plural(ours.pin, 'pin')} off ${ours.n} takedowns).`,
                score: (turn - 0.35) * 2,
            });
        }
        if (out >= 0.35) {
            work.push({
                id: 'ride',
                lead: 'Riding',
                text: `Opponents get out first after ${pct(out)} of our takedowns (${ours.out} of ${ours.n}). Some of those are cut on purpose, and a scoresheet can't tell them apart.`,
                score: (out - 0.3) * 2,
            });
        }
    }

    // The 1st period, and the periods after it.
    const [p1, p2, p3] = t.periodPoints;
    const firstShare = share(p1.us, p1.them);
    const fallRate = t.falls.bouts ? t.falls.total / t.falls.bouts : 0;
    if (p1.us + p1.them >= 30) {
        if (firstShare >= 0.58) {
            working.push({
                id: 'first',
                lead: 'Fast starts',
                text: `We outscore opponents ${p1.us}–${p1.them} in the 1st period and are ${rec(t.periods.first.won)} after winning it.`,
                score: (firstShare - 0.5) * 2,
            });
        } else if (firstShare < 0.45) {
            const falls =
                fallsMatter(t)
                    ? ` ${t.falls.total} of ${t.falls.bouts} bouts (${pct(fallRate)}) end with us pinned in the 1st.`
                    : '';
            work.push({
                id: 'first',
                lead: 'The 1st period',
                text: `We're outscored ${p1.us}–${p1.them} in the 1st and are ${rec(t.periods.first.lost)} when we lose it.${falls}`,
                score: (0.5 - firstShare) * 2 + fallRate / 2,
            });
        }
    }
    const later = { us: p2.us + p3.us, them: p2.them + p3.them };
    const laterShare = share(later.us, later.them);
    if (later.us + later.them >= 30) {
        if (laterShare >= 0.55) {
            working.push({
                id: 'later',
                lead: '2nd and 3rd periods',
                text: `We outscore opponents ${later.us}–${later.them} once a bout gets past the 1st.`,
                score: (laterShare - 0.5) * 2,
            });
        } else if (laterShare < 0.45) {
            work.push({
                id: 'later',
                lead: '2nd and 3rd periods',
                text: `Opponents outscore us ${later.them}–${later.us} once a bout gets past the 1st.`,
                score: (0.5 - laterShare) * 2,
            });
        }
    }

    // Close bouts: minor decisions, and the ones settled by 3 points or fewer.
    const minors = t.methods.find((m) => m.method === 'Minor Decision');
    if (minors && minors.w + minors.l >= 4) {
        const rate = minors.w / (minors.w + minors.l);
        const byOne = t.onePoint.filter((b) => b.result === 'Loss').length;
        const tight = record(
            wrestled(t.bouts || []).filter(
                (b) => b.method === 'Minor Decision' && Math.abs(b.pointsFor - b.pointsAgainst) <= 3,
            ),
        );
        const tightText = tight.w + tight.l >= 2 ? `, ${rec(tight)} when the margin is 3 points or fewer` : '';
        if (rate < 0.5) {
            work.push({
                id: 'close',
                lead: 'Close decisions',
                text: `${minors.w}–${minors.l} in minor decisions${tightText}${
                    byOne ? `, with ${byOne} lost by a single point` : ''
                }.`,
                score: (0.5 - rate) * 2 + 0.1,
            });
        } else if (rate >= 0.65) {
            working.push({
                id: 'close',
                lead: 'Close decisions',
                text: `${minors.w}–${minors.l} in minor decisions${tightText}.`,
                score: (rate - 0.5) * 2,
            });
        }
    }

    // Holding a lead, and coming back.
    const { led, ledAndLost, cameBack } = t.leads;
    if (led >= 8 && ledAndLost >= 4 && ledAndLost / led >= 0.2) {
        const pins = (t.leads.ledAndLostBy.find((m) => m.method === 'Pin') || { n: 0 }).n;
        work.push({
            id: 'leads',
            lead: 'Holding a lead',
            text: `We led at some point in ${led} bouts and lost ${ledAndLost} of them${pins ? `, ${pins === ledAndLost ? 'all' : pins} by pin` : ''}.`,
            score: ledAndLost / led,
        });
    }
    if (t.wrestled.w >= 8 && cameBack / t.wrestled.w >= 0.2) {
        working.push({
            id: 'comeback',
            lead: 'Coming back',
            text: `${cameBack} of our ${t.wrestled.w} wins came after trailing.`,
            score: cameBack / t.wrestled.w - 0.1,
        });
    }

    // Finishing.
    const pins = s.pins.us.reduce((a, b) => a + b, 0);
    if (t.wrestled.w >= 5 && pins / t.wrestled.w >= 0.6) {
        working.push({
            id: 'pins',
            lead: 'Finishing',
            text: `${pins} of our ${t.wrestled.w} wins are pins.`,
            score: pins / t.wrestled.w - 0.55,
        });
    }

    const top = (list) => list.sort((a, b) => b.score - a.score).slice(0, limit);
    return { working: top(working), work: top(work) };
}

/** Everything the page shows for one team. */
export function teamInsights({ bouts, teamMatches, season, team, priorIds }) {
    const mine = bouts.filter((b) => b.team === team);
    const duals = teamDuals(teamMatches, season, team);
    const lastDate = mine.reduce((max, b) => (b.date > max ? b.date : max), '');
    const out = {
        team: TEAMS[team],
        bouts: mine,
        dualRecord: {
            w: duals.filter((t) => t.team_result === 'Win').length,
            l: duals.filter((t) => t.team_result === 'Loss').length,
        },
        duals,
        all: record(mine),
        wrestled: record(wrestled(mine)),
        lastMeet: lastDate ? meets(mine.filter((b) => b.date === lastDate)).pop() : null,
        firstScore: firstScore(mine),
        scoring: scoringTotals(mine),
        methods: methods(mine),
        onePoint: onePointBouts(mine),
        periodStarts: periodStarts(mine),
        falls: firstPeriodFalls(mine),
        periodPoints: periodPoints(mine),
        afterTakedown: afterTakedown(mine),
        leads: leads(mine),
        periods: periodsWon(mine),
        points: pointShare(mine),
        bands: weightBands(mine, TEAMS[team].bands),
        experience: experience(mine, priorIds),
        wrestlers: wrestlerLines(mine, TEAMS[team].minBouts),
        meets: meetLines(mine),
        leaders: leaderBoards(mine, TEAMS[team].minBouts),
    };
    out.focus = focusAreas(out);
    return out;
}

// ---------------------------------------------------------------------------
// This season against last season, through the same date
// ---------------------------------------------------------------------------

/** '2026-2027' -> '2025-2026'. */
export function previousSeason(season) {
    const [a, b] = String(season).split('-').map(Number);
    return `${a - 1}-${b - 1}`;
}

/** The date in `season` with the same month and day as `monthDay` ('12-15'). */
export function sameDateIn(season, monthDay) {
    const [start, end] = String(season).split('-');
    return `${monthDay >= '07-01' ? start : end}-${monthDay}`;
}

/** Results and scoring actions for one team's bouts, for the comparison. */
export function comparisonLine(bouts) {
    const list = wrestled(bouts);
    const r = record(list);
    const broken = list.filter((b) => b.hasBreakdown);
    const n = broken.length;
    const sum = (key) => broken.reduce((s, b) => s + stat(b, key), 0);
    const td = { us: sum('takedowns_for'), them: sum('takedowns_against') };
    const nf = { us: sum('nearfall_points_for'), them: sum('nearfall_points_against') };
    const out = {
        us: sum('escapes_for') + sum('reversals_for'),
        them: sum('escapes_against') + sum('reversals_against'),
    };
    const per = (x) => (n ? x / n : null);
    const ratio = (a, b) => (b ? a / b : null);
    return {
        ...r,
        bouts: list.length,
        wrestlers: new Set(list.map((b) => b.wrestlerId)).size,
        pinned: list.filter((b) => b.result === 'Loss' && b.method === 'Pin').length,
        pinnedFirst: list.filter(isPinnedFirst).length,
        breakdowns: n,
        tdPerBout: { us: per(td.us), them: per(td.them) },
        tdShare: td.us + td.them ? td.us / (td.us + td.them) : null,
        nfPerBout: { us: per(nf.us), them: per(nf.them) },
        nfGivenPerTheirTd: ratio(nf.them, td.them),
        nfScoredPerOurTd: ratio(nf.us, td.us),
        weGetOutPerTheirTd: ratio(out.us, td.them),
        theyGetOutPerOurTd: ratio(out.them, td.us),
        pinnedFirstOfBreakdowns: n ? broken.filter(isPinnedFirst).length / n : null,
        pointShare: pointShare(list).share,
    };
}

/**
 * This season against last season through the same month and day.
 * Returns { cutoff, lastCutoff, lastSeason, teams: { team: { last, now } },
 * duals: same opponents both years, tournaments: same tournaments both years }.
 */
export function compareSeasons({ regularSeason, individual, teamMatches, season, sheets, thisBouts }) {
    const lastSeason = previousSeason(season);
    const latest = thisBouts.reduce((max, b) => (b.date > max ? b.date : max), '');
    if (!latest) return null;
    const monthDay = latest.slice(5);
    const lastCutoff = sameDateIn(lastSeason, monthDay);
    const lastBouts = buildBouts({ regularSeason, individual, teamMatches, sheets, season: lastSeason }).filter(
        (b) => b.date <= lastCutoff,
    );
    if (!lastBouts.length) return null;

    const teams = {};
    TEAM_IDS.forEach((team) => {
        teams[team] = {
            last: comparisonLine(lastBouts.filter((b) => b.team === team)),
            now: comparisonLine(thisBouts.filter((b) => b.team === team)),
        };
    });

    // The same dual both years: same school, same team.
    const dualsIn = (s, cutoff) =>
        teamMatches.filter(
            (t) =>
                t.season === s &&
                t.team_match_id !== PLACEHOLDER_TEAM_MATCH &&
                dateOf(t.match_date) <= cutoff,
        );
    const lastDuals = new Map(dualsIn(lastSeason, lastCutoff).map((t) => [t.opponent_school, t]));
    const duals = dualsIn(season, latest)
        .filter((t) => lastDuals.has(t.opponent_school))
        .map((t) => ({ team: dualTeam(t), school: untagged(t.opponent_school), last: lastDuals.get(t.opponent_school), now: t }))
        .sort((a, b) => dateOf(a.now.match_date).localeCompare(dateOf(b.now.match_date)));

    // The same tournament both years, and the wrestlers who were at both.
    const names = (list) => new Set(list.filter((b) => b.src === 'tournament').map((b) => b.tournament));
    const lastNames = names(lastBouts);
    const tournaments = [...names(thisBouts)]
        .filter((name) => lastNames.has(name))
        .map((name) => {
            const at = (list) => groupBy(wrestled(list).filter((b) => b.tournament === name), (b) => b.wrestlerId);
            const a = at(lastBouts);
            const b = at(thisBouts);
            const both = [...b.keys()].filter((id) => a.has(id));
            const rows = both
                .map((id) => ({ id, name: b.get(id)[0].name, last: record(a.get(id)), now: record(b.get(id)) }))
                .sort((x, y) => x.name.localeCompare(y.name));
            return {
                name,
                last: record(wrestled(lastBouts).filter((x) => x.tournament === name)),
                now: record(wrestled(thisBouts).filter((x) => x.tournament === name)),
                rows,
                together: {
                    last: record(both.flatMap((id) => a.get(id))),
                    now: record(both.flatMap((id) => b.get(id))),
                },
            };
        });

    return { cutoff: latest, lastCutoff, lastSeason, teams, duals, tournaments };
}

/** The whole page: { season, bouts, teams, overall, comparison, latest }. */
export function seasonInsights({ regularSeason = [], individual = [], teamMatches = [], sheets = {}, season }) {
    const bouts = buildBouts({ regularSeason, individual, teamMatches, sheets, season });
    const priorIds = priorWrestlers(regularSeason, individual, season);
    const teams = {};
    TEAM_IDS.forEach((team) => {
        teams[team] = teamInsights({ bouts, teamMatches, season, team, priorIds });
    });
    const latest = bouts.reduce((max, b) => (b.date > max ? b.date : max), '');
    return {
        season,
        bouts,
        latest,
        first: bouts.length ? bouts[0].date : '',
        teams,
        overall: firstScore(bouts),
        dualCount: new Set(bouts.filter((b) => b.src === 'dual').map((b) => b.teamMatchId)).size,
        tournamentBouts: bouts.filter((b) => b.src === 'tournament').length,
        comparison: compareSeasons({ regularSeason, individual, teamMatches, season, sheets, thisBouts: bouts }),
    };
}
