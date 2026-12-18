/**
 * The live bout model.
 *
 * A bout is scored as an append-only list of events -- one per tap -- rather
 * than as editable text. That ordering is what makes undo trustworthy: the last
 * thing entered is the last thing removed, which is how a scorer thinks when
 * the wrong button gets hit mid-scramble.
 *
 * The period cells the scoring engine wants are derived from that list, so what
 * finally gets submitted is exactly the same shape a paper sheet produces.
 */

import { parseCell, PERIOD_ORDER, PERIOD_COLUMNS, deriveDual, rulesForSeason, seasonForDate } from './scoring';

/** The fourteen boys' classes, in ladder order. */
export const WEIGHT_CLASSES = [106, 113, 120, 126, 132, 138, 144, 150, 157, 165, 175, 190, 215, 285];

/** The fourteen girls' classes, in ladder order. */
export const GIRLS_WEIGHT_CLASSES = [100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 155, 170, 190, 235];

export const DIVISION_BOYS = 'boys';
export const DIVISION_GIRLS = 'girls';

/** Varsity unless the dual is set up as JV. */
export const LEVEL_VARSITY = 'varsity';
export const LEVEL_JV = 'jv';
export const levelOf = (level) => (String(level || '').toLowerCase() === LEVEL_JV ? LEVEL_JV : LEVEL_VARSITY);

/** Both ladders, boys first, the order the weight pickers list them in. */
export const WEIGHT_DIVISIONS = [
    { id: DIVISION_BOYS, label: 'Boys', weights: WEIGHT_CLASSES },
    { id: DIVISION_GIRLS, label: 'Girls', weights: GIRLS_WEIGHT_CLASSES },
];

/** The ladder for a division; anything unrecognised is the boys'. */
export const weightsFor = (division) => (division === DIVISION_GIRLS ? GIRLS_WEIGHT_CLASSES : WEIGHT_CLASSES);

/**
 * Which ladder a sheet is on.
 *
 * A sheet made before there were two has no division, and was always the boys'
 * -- unless its weight is one only the girls have. 120 and 190 are on both
 * ladders, which is why a sheet carries its division rather than having it
 * guessed from the number.
 */
export function divisionOf(division, weight = null) {
    if (division === DIVISION_GIRLS || division === DIVISION_BOYS) return division;
    const w = Number(weight);
    return GIRLS_WEIGHT_CLASSES.includes(w) && !WEIGHT_CLASSES.includes(w) ? DIVISION_GIRLS : DIVISION_BOYS;
}

/** A dual's ladder: its own division, or girls when any bout is at a girls-only weight. */
export function dualDivisionOf(division, bouts = []) {
    if (division === DIVISION_GIRLS || division === DIVISION_BOYS) return division;
    return (bouts || []).some((bout) => divisionOf(null, bout.weight) === DIVISION_GIRLS)
        ? DIVISION_GIRLS
        : DIVISION_BOYS;
}

/**
 * A weight picker's value: the division and the weight together.
 *
 * Boys' 120 and girls' 120 are different choices, so the number alone cannot
 * be the value. An empty weight is that division's ladder with no draw.
 */
export const weightKey = (division, weight = '') => `${divisionOf(division, weight)}:${weight ?? ''}`;

export function parseWeightKey(key) {
    const [division, weight] = String(key || '').split(':');
    return {
        division: divisionOf(division, weight),
        weight: weight === undefined || weight === '' ? null : Number(weight),
    };
}

export const BOUT_SCHEDULED = 'Scheduled';
export const BOUT_IN_PROGRESS = 'In Progress';
export const BOUT_FINAL = 'Final';

export const SIDE_OURS = 'ours';
export const SIDE_THEIRS = 'theirs';
/** Neither team fielded a wrestler: a double forfeit, worth nothing to anyone. */
export const SIDE_BOTH = 'both';

export { PERIOD_ORDER, PERIOD_COLUMNS };

/**
 * The scoring picklist, built for the season in force.
 *
 * The takedown is the only action whose value moved, so it is the only one that
 * has to be asked for rather than hardcoded.
 */
export function buildScoringActions(rules) {
    return [
        { token: `T${rules.takedownPoints}`, label: 'Takedown', short: 'TD', points: rules.takedownPoints },
        { token: 'E1', label: 'Escape', short: 'ESC', points: 1 },
        { token: 'R2', label: 'Reversal', short: 'REV', points: 2 },
        { token: 'N2', label: 'Near fall 2', short: 'NF2', points: 2 },
        { token: 'N3', label: 'Near fall 3', short: 'NF3', points: 3 },
        { token: 'N4', label: 'Near fall 4', short: 'NF4', points: 4 },
        { token: 'P1', label: 'Penalty 1', short: 'P1', points: 1 },
        { token: 'P2', label: 'Penalty 2', short: 'P2', points: 2 },
    ];
}

/**
 * Marks that end the bout.
 *
 * These land on the line of the wrestler they decided in favour of, the same
 * way they are written on paper -- so the label has to say 'wins by', or a
 * scorer will read 'DQ' as the wrestler who was disqualified.
 */
export const TERMINAL_ACTIONS = [
    { token: 'Pin', label: 'Wins by pin / fall', short: 'PIN' },
    { token: 'DQ', label: 'Wins by disqualification', short: 'DQ' },
    { token: 'Def', label: 'Wins by default (injury)', short: 'DEF' },
];

export function rulesForDate(matchDate) {
    return rulesForSeason(seasonForDate(new Date(matchDate)));
}

export function isTerminalToken(token) {
    return TERMINAL_ACTIONS.some((action) => action.token === token);
}

/**
 * A token in words: 'Takedown +3' rather than 'T3'.
 *
 * The running log reads back to whoever is scoring, so it has to be legible to
 * someone who has not learned the shorthand yet.
 */
export function describeToken(token, rules) {
    const scoring = buildScoringActions(rules).find((action) => action.token === token);
    if (scoring) return `${scoring.label} +${scoring.points}`;

    const terminal = TERMINAL_ACTIONS.find((action) => action.token === token);
    if (terminal) return terminal.label;

    return token;
}

/**
 * Order the ladder from the drawn starting weight, wrapping around.
 *
 * A dual starts at a randomly drawn weight -- the asterisk on the paper sheet --
 * and runs the ladder from there. Without a draw the card is just the lightest
 * up: 106 for the boys, 100 for the girls.
 */
export function boutOrder(startingWeight, division = DIVISION_BOYS) {
    const ladder = weightsFor(division);
    const start = ladder.indexOf(Number(startingWeight));
    if (start <= 0) return [...ladder];
    return [...ladder.slice(start), ...ladder.slice(0, start)];
}

let eventSeq = 0;

function eventId() {
    eventSeq += 1;
    return `ev_${Date.now().toString(36)}_${eventSeq}`;
}

export function createBout(weight) {
    return {
        weight,
        wrestlerId: null,
        wrestler: '',
        opponent: '',
        events: [],
        status: BOUT_SCHEDULED,
        /** 'ours' | 'theirs' | null -- set when a side does not field a wrestler. */
        forfeit: null,
        /** Only needed when the tokens cannot name a winner (DQ, default). */
        winner: null,
        method: null,
    };
}

/** Fold the event list into the period cells the engine reads. */
export function eventsToCells(events) {
    const cells = { ours: {}, theirs: {} };
    for (const event of events || []) {
        const line = cells[event.side];
        if (!line) continue;
        line[event.period] = line[event.period] ? `${line[event.period]} ${event.token}` : event.token;
    }
    return cells;
}

export function addEvent(bout, { side, period, token }) {
    const event = { id: eventId(), side, period, token, at: new Date().toISOString() };
    const status = bout.status === BOUT_SCHEDULED ? BOUT_IN_PROGRESS : bout.status;
    return { ...bout, events: [...bout.events, event], status };
}

export function undoLastEvent(bout) {
    if (!bout.events.length) return bout;
    return { ...bout, events: bout.events.slice(0, -1) };
}

export function removeEvent(bout, eventId_) {
    return { ...bout, events: bout.events.filter((e) => e.id !== eventId_) };
}

/** Who a team point deduction can be against. */
export const DEDUCTION_SIDES = [SIDE_OURS, SIDE_THEIRS];
/** The API refuses more than this in one deduction: a bigger number is a typo. */
export const MAX_DEDUCTION = 10;

/**
 * Take team points off a team for misconduct.
 *
 * Kept on the bout it happened during or after, the way the official book
 * marks it. It comes off the team's score and leaves the bout's own result and
 * team points alone.
 */
export function addDeduction(bout, { side, points, reason = '' }) {
    const deduction = { id: eventId(), side, points: Number(points), reason: String(reason || '').trim() };
    return { ...bout, deductions: [...(bout.deductions || []), deduction] };
}

export function removeDeduction(bout, deductionId) {
    return { ...bout, deductions: (bout.deductions || []).filter((d) => d.id !== deductionId) };
}

/**
 * Every deduction on the sheet, in bout order, with the weight it was marked at.
 *
 * A deduction counts whatever became of its bout: a coach penalised during a
 * bout that was then forfeited still cost the team the point.
 */
export function teamDeductions(bouts) {
    const all = [];
    for (const bout of bouts || []) {
        for (const deduction of bout.deductions || []) {
            const points = Number(deduction.points);
            if (!DEDUCTION_SIDES.includes(deduction.side) || !Number.isInteger(points) || points < 1) continue;
            all.push({ ...deduction, points, weight: bout.weight });
        }
    }
    return all;
}

/** Points on one side so far, ignoring marks that only end the bout. */
export function sidePoints(cells) {
    let total = 0;
    for (const column of PERIOD_ORDER) {
        let tokens;
        try {
            tokens = parseCell(cells[column]);
        } catch (err) {
            continue;
        }
        for (const token of tokens) {
            if (!token.terminal) total += token.points;
        }
    }
    return total;
}

/** The running score of one bout, safe to call while it is still going. */
export function boutScore(bout) {
    const cells = eventsToCells(bout.events);
    return { ours: sidePoints(cells.ours), theirs: sidePoints(cells.theirs) };
}

/** A bout counts toward the team score once it is final or conceded. */
export function isDecided(bout) {
    return bout.status === BOUT_FINAL || Boolean(bout.forfeit);
}

/**
 * Whether a decided bout can safely be scored.
 *
 * A blank name is not a forfeit. The engine reads an empty line as one, so a
 * bout finalised before the wrestlers were filled in would quietly award six
 * points to the other team -- a wrong answer that looks like a real result and
 * that nobody would catch until the dual did not add up. Forfeits are declared
 * with the forfeit control or they do not happen.
 */
export function boutReadiness(bout) {
    if (bout.forfeit) return { ready: true, reason: null };
    if (!String(bout.wrestler || '').trim()) {
        return { ready: false, reason: 'choose our wrestler, or mark a forfeit' };
    }
    if (!String(bout.opponent || '').trim()) {
        return { ready: false, reason: "enter the opponent's name, or mark a forfeit" };
    }
    return { ready: true, reason: null };
}

/**
 * Translate one live bout into the engine's input shape.
 *
 * The forfeit is passed as a declaration rather than encoded into the names.
 * Writing 'FF' onto the blank line used to mean a bout we conceded, where
 * nobody had recorded an opponent, arrived at the engine as two blank lines and
 * scored nothing for either team.
 */
export function boutToEngineInput(bout) {
    const cells = eventsToCells(bout.events);
    return {
        weight: bout.weight,
        forfeitedBy: bout.forfeit || null,
        wrestler: bout.wrestler,
        opponent: bout.opponent,
        ours: cells.ours,
        theirs: cells.theirs,
        method: bout.method || null,
        winner: bout.winner || null,
    };
}

/**
 * Derive the dual as it stands.
 *
 * Only decided bouts are handed to the engine -- a bout nobody has wrestled yet
 * has two blank lines, which the engine rightly refuses. The running team score
 * is therefore the score so far, not a prediction.
 *
 * `ourScore` and `opponentScore` have any team point deductions taken off;
 * `boutsOurScore` and `boutsOpponentScore` are the bouts alone. The tiebreaker
 * point is added only when the dual is finished (see SubmitDialog).
 */
export function deriveLiveDual(draft) {
    const bouts = draft.bouts || [];
    const decided = bouts.filter(isDecided);

    // A decided bout missing a name is held back rather than scored, so a
    // half-filled row can never masquerade as a forfeit.
    const scorable = [];
    const incomplete = [];
    for (const bout of decided) {
        if (boutReadiness(bout).ready) scorable.push(bout);
        else incomplete.push(bout);
    }

    const result = deriveDual(scorable.map(boutToEngineInput), new Date(draft.matchDate));

    const byWeight = {};
    for (const bout of result.bouts) byWeight[bout.weight] = bout;

    const deductions = teamDeductions(bouts);
    const deducted = (side) => deductions.filter((d) => d.side === side).reduce((sum, d) => sum + d.points, 0);
    const ourDeducted = deducted(SIDE_OURS);
    const opponentDeducted = deducted(SIDE_THEIRS);

    return {
        ...result,
        ourScore: result.ourScore - ourDeducted,
        opponentScore: result.opponentScore - opponentDeducted,
        boutsOurScore: result.ourScore,
        boutsOpponentScore: result.opponentScore,
        deductions,
        ourDeducted,
        opponentDeducted,
        errors: [
            ...result.errors,
            ...incomplete.map((bout) => `${bout.weight}: ${boutReadiness(bout).reason}`),
        ],
        byWeight,
        decidedCount: scorable.length,
        incomplete,
        remaining: bouts.length - scorable.length,
    };
}
