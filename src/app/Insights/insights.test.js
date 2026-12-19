import {
    afterTakedown,
    buildBouts,
    compareSeasons,
    firstPeriodFalls,
    fallsMatter,
    firstScore,
    focusAreas,
    leaderBoards,
    leads,
    periodsWon,
    pointShare,
    periodStarts,
    previousSeason,
    priorWrestlers,
    sameDateIn,
    seasonInsights,
    trimSheet,
    weightBands,
    TEAMS,
} from './insights';
import { meetName, rec, signed1 } from './format';
import { sheetListSignature } from './insightsData';

const SEASON = '2026-2027';

const ev = (side, token, period = 1) => ({ side: side === 'u' ? 'ours' : 'theirs', token, period: String(period) });

const stats = (over = {}) => ({
    method_of_result: 'Pin',
    period: '1st',
    has_breakdown: true,
    takedowns_for: 0,
    takedowns_against: 0,
    ...over,
});

let nextId = 1;
const bout = (over) => ({
    match_id: nextId,
    id: nextId++,
    season: SEASON,
    match_date: '2026-12-08',
    match_result: 'Win',
    weight_class: 150,
    wrestler_id: 1,
    wrestler_name: 'Al A',
    team_match_id: 1,
    scoresheet_id: 10,
    match_stats: stats(),
    ...over,
});

const teamMatches = [
    { team_match_id: 1, season: SEASON, match_date: '2026-12-08', opponent_school: 'Carver', team_result: 'Win', team_score: 60, opponent_score: 10 },
    { team_match_id: 2, season: SEASON, match_date: '2026-12-08', opponent_school: 'Carver (Girls)', team_result: 'Loss', team_score: 20, opponent_score: 50 },
    { team_match_id: 3, season: SEASON, match_date: '2026-12-11', opponent_school: 'Dundalk (JV)', team_result: 'Win', team_score: 40, opponent_score: 30 },
    { team_match_id: 9, season: '2025-2026', match_date: '2025-12-09', opponent_school: 'Carver', team_result: 'Win', team_score: 50, opponent_score: 20 },
    { team_match_id: 24, season: SEASON, match_date: '2026-12-05', opponent_school: 'Tournament', team_result: 'Win' },
];

// Dual sheet 10 (varsity Carver): 150 we take down and pin; 157 they take
// down and pin; 165 a forfeit. Sheet 11 (girls Carver): 105 a penalty point
// first, then their takedown, our escape, our takedown, our pin in the 2nd.
// Sheet 12 (JV Dundalk): 138 we score first, then get reversed and pinned.
const sheets = {
    10: trimSheet({
        scoresheet_id: 10,
        kind: 'dual',
        bouts: JSON.stringify([
            { weight: 150, events: [ev('u', 'T3'), ev('u', 'Pin')] },
            { weight: 157, events: [ev('t', 'T3'), ev('t', 'Pin')] },
            { weight: 165, events: [] },
        ]),
    }),
    11: trimSheet({
        scoresheet_id: 11,
        kind: 'dual',
        bouts: [
            {
                weight: 105,
                events: [ev('u', 'P1'), ev('t', 'T3'), ev('u', 'E1'), ev('u', 'T3', 2), ev('u', 'Pin', 2)],
            },
        ],
    }),
    12: trimSheet({
        scoresheet_id: 12,
        kind: 'dual',
        bouts: [{ weight: 138, events: [ev('u', 'T3'), ev('t', 'R2'), ev('t', 'Pin')] }],
    }),
    20: trimSheet({
        scoresheet_id: 20,
        kind: 'tournament',
        bouts: [{ weight: 150, matchId: 500, events: [ev('t', 'T3'), ev('u', 'E1'), ev('u', 'T3', 2), ev('t', 'E1', 2), ev('u', 'N2', 3)] }],
    }),
};

const regularSeason = [
    bout({ weight_class: 150, match_stats: stats({ takedowns_for: 1 }) }),
    bout({ weight_class: 157, wrestler_id: 2, wrestler_name: 'Bo B', match_result: 'Loss', match_stats: stats({ takedowns_against: 1 }) }),
    bout({ weight_class: 165, wrestler_id: 3, wrestler_name: 'Cy C', match_stats: stats({ method_of_result: 'Forfeit', period: null }) }),
    bout({ weight_class: 105, wrestler_id: 4, wrestler_name: 'Di D', team_match_id: 2, scoresheet_id: 11, match_stats: stats({ period: '2nd', takedowns_for: 1, takedowns_against: 1 }) }),
    bout({ weight_class: 138, wrestler_id: 5, wrestler_name: 'Ed E', team_match_id: 3, scoresheet_id: 12, match_date: '2026-12-11', match_result: 'Loss' }),
    // Last season, same date window and after it.
    bout({ season: '2025-2026', match_date: '2025-12-09', team_match_id: 9, scoresheet_id: null, wrestler_id: 2, wrestler_name: 'Bo B', match_stats: stats({ takedowns_for: 2 }) }),
    bout({ season: '2025-2026', match_date: '2026-01-20', team_match_id: 9, scoresheet_id: null, wrestler_id: 2, wrestler_name: 'Bo B', match_result: 'Loss' }),
];

const individual = [
    bout({
        match_id: 500,
        team_match_id: 24,
        scoresheet_id: 20,
        match_date: '2026-12-05',
        match_stats: stats({ method_of_result: 'Minor Decision', period: '3rd', tournament: 'Knightmare', total_points_for: 6, total_points_against: 5 }),
    }),
];

const build = () => buildBouts({ regularSeason, individual, teamMatches, sheets, season: SEASON });
const byName = (bouts, name, date) => bouts.find((b) => b.name === name && (!date || b.date === date));

describe('buildBouts', () => {
    it('puts each bout on its team and finds its scoresheet events', () => {
        const bouts = build();
        expect(bouts).toHaveLength(6);
        expect(byName(bouts, 'Al A', '2026-12-08').team).toBe('varsity');
        expect(byName(bouts, 'Di D').team).toBe('girls');
        expect(byName(bouts, 'Ed E').team).toBe('jv');
        expect(byName(bouts, 'Bo B').events.map((e) => e.token)).toEqual(['T3', 'Pin']);
        // The tournament bout is matched to its sheet by match id.
        const tourney = byName(bouts, 'Al A', '2026-12-05');
        expect(tourney.src).toBe('tournament');
        expect(tourney.events).toHaveLength(5);
        expect(byName(bouts, 'Cy C').wrestled).toBe(false);
    });
});

describe('the scoring-order numbers', () => {
    it('skips penalty points when asking who scored first', () => {
        const bouts = build();
        const girls = bouts.filter((b) => b.team === 'girls');
        // Di D's first point was a penalty point; the first real score was theirs.
        expect(firstScore(girls)).toEqual({ us: { w: 0, l: 0 }, them: { w: 1, l: 0 } });
        expect(firstScore(bouts.filter((b) => b.team === 'varsity'))).toEqual({
            us: { w: 1, l: 0 },
            them: { w: 1, l: 1 },
        });
    });

    it('tells a fall straight off the takedown from one after we scored', () => {
        const bouts = build();
        expect(firstPeriodFalls(bouts.filter((b) => b.team === 'varsity'))).toMatchObject({
            total: 1,
            straight: 1,
            afterLead: 0,
        });
        expect(firstPeriodFalls(bouts.filter((b) => b.team === 'jv'))).toMatchObject({
            total: 1,
            straight: 0,
            afterLead: 1,
        });
    });

    it('says what came next after a takedown', () => {
        const a = afterTakedown(build().filter((b) => b.team === 'varsity'));
        // Ours: Al's pin, Al's escape-given-up in the tournament.
        expect(a.ours).toMatchObject({ n: 2, pin: 1, out: 1 });
        // Theirs: Bo pinned, Al escaped at the tournament.
        expect(a.theirs).toMatchObject({ n: 2, pin: 1, out: 1 });
    });

    it('deduces where a period started from its first score', () => {
        const s = periodStarts(build().filter((b) => b.team === 'varsity'));
        // Tournament bout: 2nd starts with our takedown (neutral), 3rd with our near fall (top).
        expect(s.neutral).toMatchObject({ periods: 1, w: 1, l: 0, t: 0 });
        expect(s.neutral.net).toBe(2); // T3 for us, E1 against
        expect(s.top).toMatchObject({ periods: 1, w: 1 });
        expect(s.bottom.periods).toBe(0);
    });

    it('tracks leads and the score after the 1st', () => {
        const jv = leads(build().filter((b) => b.team === 'jv'));
        expect(jv.ledAndLost).toBe(1);
        const v = leads(build().filter((b) => b.team === 'varsity'));
        expect(v.cameBack).toBe(1);
        // The tournament bout was 1-3 after the 1st and won.
        expect(v.afterFirst.behind).toEqual({ w: 1, l: 0 });
    });
});

describe('weight bands', () => {
    it('groups light, middle and heavy and leaves forfeits out', () => {
        const bands = weightBands(build().filter((b) => b.team === 'varsity'), TEAMS.varsity.bands);
        expect(bands.map((b) => b.label)).toEqual(['Lightweights', 'Middleweights', 'Heavyweights']);
        expect(bands[1]).toMatchObject({ w: 2, l: 1 });
    });
});

describe('weight groups', () => {
    const at = (weight, result = 'Win') => ({ weight, result, wrestled: true, pointsFor: 4, pointsAgainst: 2, wrestlerId: weight });
    it('puts a bout in the first group whose top weight it is at or under', () => {
        const bands = weightBands([at(132), at(134), at(165), at(175, 'Loss'), at(285)], TEAMS.varsity.bands);
        expect(bands.map((b) => [b.id, b.w, b.l])).toEqual([
            ['light', 1, 0],
            ['middle', 2, 0],
            ['heavy', 1, 1],
        ]);
        expect(bands[0].points).toEqual({ us: 4, them: 2, share: 4 / 6 });
    });

    it('uses the girls ladder for the girls', () => {
        const bands = weightBands([at(120), at(125), at(145), at(155)], TEAMS.girls.bands);
        expect(bands.map((b) => b.w)).toEqual([1, 2, 1]);
        expect(bands.map((b) => b.range)).toEqual(['100–120', '125–145', '155–235']);
    });
});

describe('periods and point share', () => {
    it('gives the period a fall ends in to the winner and counts the rest by points', () => {
        const p = periodsWon(build().filter((b) => b.team === 'varsity'));
        // Al's pin wins his 1st, Bo's pin loses his; Al's decision went
        // lost (T3 to E1), won (T3 to E1), won (N2).
        expect(p).toMatchObject({ won: 3, lost: 2, tied: 0 });
        expect(p.byPeriod).toEqual([
            { period: 1, won: 1, lost: 2, tied: 0 },
            { period: 2, won: 1, lost: 0, tied: 0 },
            { period: 3, won: 1, lost: 0, tied: 0 },
        ]);
        expect(p.first.lost).toEqual({ w: 1, l: 1 });
    });

    it('shares the match points of wrestled bouts', () => {
        // Only the tournament bout carries a score (6-5); the forfeit is left out.
        expect(pointShare(build().filter((b) => b.team === 'varsity'))).toEqual({ us: 6, them: 5, share: 6 / 11 });
        expect(pointShare([]).share).toBeNull();
    });
});

describe('strengths and areas to work on', () => {
    const team = (over = {}) => ({
        scoring: {
            takedowns: { us: 30, them: 10 },
            escapes: { us: 7, them: 3 },
            reversals: { us: 1, them: 0 },
            moreTakedowns: { w: 12, l: 1 },
            fewerTakedowns: { w: 1, l: 4 },
            pins: { us: [2, 1, 0] },
        },
        afterTakedown: {
            theirs: { n: 10, pin: 1, nearFall: 1, out: 6, nothing: 2, other: 0 },
            ours: { n: 30, pin: 3, nearFall: 6, out: 12, nothing: 9, other: 0 },
        },
        periodPoints: [
            { period: 1, us: 20, them: 20 },
            { period: 2, us: 10, them: 10 },
            { period: 3, us: 10, them: 10 },
        ],
        falls: { total: 1, bouts: 20 },
        periods: { first: { won: { w: 5, l: 1 }, tied: { w: 0, l: 0 }, lost: { w: 1, l: 5 } } },
        methods: [],
        onePoint: [],
        leads: { led: 10, ledAndLost: 1, ledAndLostBy: [], cameBack: 1 },
        wrestled: { w: 12, l: 8 },
        ...over,
    });

    it('names what clears the bar and what falls short, with the riding caveat', () => {
        const f = focusAreas(team());
        expect(f.working.map((x) => x.id)).toEqual(['feet', 'bottom']);
        expect(f.working[0].text).toContain('75% of the takedowns (30–10)');
        expect(f.work.map((x) => x.id)).toEqual(['ride']);
        expect(f.work[0].text).toContain('cut on purpose');
    });

    it('judges bottom by whole-bout escapes and reversals, and near fall given up', () => {
        // 8 outs against 10 takedowns, 1 of 10 straight to near fall: a strength.
        expect(focusAreas(team()).working.find((x) => x.id === 'bottom').text).toBe(
            "We escaped or reversed 8 times against opponents' 10 takedowns, and only 10% of their takedowns go straight to near fall.",
        );
        const stuck = {
            scoring: { ...team().scoring, escapes: { us: 3, them: 3 }, reversals: { us: 1, them: 0 } },
            afterTakedown: { ...team().afterTakedown, theirs: { n: 10, pin: 5, nearFall: 2, out: 2, nothing: 1, other: 0 } },
        };
        const quiet = focusAreas(team(stuck)).work.find((x) => x.id === 'bottom');
        expect(quiet.text).toBe("We escaped or reversed only 4 times against opponents' 10 takedowns.");
        const falls = focusAreas(team({ ...stuck, falls: { total: 6, bouts: 20 } })).work.find((x) => x.id === 'bottom');
        expect(falls.text).toContain('50% of their takedowns end with us pinned before we score.');
    });

    it('counts close decisions by the margin too', () => {
        const dec = (result, f, a) => ({ wrestled: true, result, method: 'Minor Decision', pointsFor: f, pointsAgainst: a });
        const f = focusAreas(
            team({
                methods: [{ method: 'Minor Decision', w: 2, l: 3 }],
                onePoint: [{ result: 'Loss' }],
                bouts: [dec('Win', 4, 2), dec('Loss', 7, 8), dec('Loss', 5, 8), dec('Win', 9, 3), dec('Loss', 2, 7)],
            }),
        );
        expect(f.work.find((x) => x.id === 'close').text).toBe(
            '2–3 in minor decisions, 1–2 when the margin is 3 points or fewer, with 1 lost by a single point.',
        );
    });

    it('mentions 1st-period falls only when they are a real pattern', () => {
        const slow = { periodPoints: [{ us: 10, them: 30 }, { us: 10, them: 10 }, { us: 10, them: 10 }] };
        const few = focusAreas(team(slow)).work.find((x) => x.id === 'first');
        expect(few.text).not.toContain('pinned in the 1st');
        const many = focusAreas(team({ ...slow, falls: { total: 8, bouts: 20 } })).work.find((x) => x.id === 'first');
        expect(many.text).toContain('8 of 20 bouts (40%) end with us pinned in the 1st');
        expect(fallsMatter({ falls: { total: 3, bouts: 20 } })).toBe(false);
        expect(fallsMatter({ falls: { total: 4, bouts: 20 } })).toBe(true);
    });

    it('says nothing on a small sample', () => {
        const thin = team({
            scoring: { ...team().scoring, takedowns: { us: 4, them: 1 } },
            afterTakedown: { theirs: { n: 3, pin: 0, out: 3 }, ours: { n: 4, pin: 0, nearFall: 0, out: 3 } },
        });
        const f = focusAreas(thin);
        expect(f.working).toEqual([]);
        expect(f.work).toEqual([]);
    });
});

describe('seasons', () => {
    it('finds the same date last season', () => {
        expect(previousSeason('2026-2027')).toBe('2025-2026');
        expect(sameDateIn('2025-2026', '12-15')).toBe('2025-12-15');
        expect(sameDateIn('2025-2026', '01-20')).toBe('2026-01-20');
    });

    it('counts returning wrestlers from earlier seasons only', () => {
        const prior = priorWrestlers(regularSeason, individual, SEASON);
        expect([...prior]).toEqual([2]);
    });

    it('compares through the same date and pairs the same dual', () => {
        const c = compareSeasons({
            regularSeason,
            individual,
            teamMatches,
            sheets,
            season: SEASON,
            thisBouts: build(),
        });
        expect(c.lastCutoff).toBe('2025-12-11');
        // Bo's January bout is after the cutoff.
        expect(c.teams.varsity.last).toMatchObject({ w: 1, l: 0, bouts: 1 });
        expect(c.duals.map((d) => d.school)).toEqual(['Carver']);
    });

    it('builds the whole page', () => {
        const data = seasonInsights({ regularSeason, individual, teamMatches, sheets, season: SEASON });
        expect(data.latest).toBe('2026-12-11');
        expect(data.teams.varsity.dualRecord).toEqual({ w: 1, l: 0 });
        expect(data.teams.girls.dualRecord).toEqual({ w: 0, l: 1 });
        expect(data.teams.varsity.all).toEqual({ w: 3, l: 1 });
        expect(data.teams.varsity.wrestled).toEqual({ w: 2, l: 1 });
        expect(data.teams.varsity.onePoint.map((b) => b.name)).toEqual(['Al A']);
        expect(data.teams.varsity.meets.map(meetName)).toEqual(['Knightmare', 'Carver dual']);
    });
});

describe('leader boards', () => {
    // Built bouts, as buildBouts returns them.
    let id = 1000;
    const b = (name, over = {}, st = {}) => ({
        id: id++,
        wrestlerId: name,
        name,
        date: '2026-12-08',
        result: 'Win',
        method: 'Pin',
        period: 1,
        wrestled: true,
        hasBreakdown: true,
        oppName: 'X. Opp',
        oppSchool: 'Carver',
        events: [ev('u', 'T3')],
        ...over,
        stats: { takedowns_for: 1, takedowns_against: 0, nearfall_points_for: 0, nearfall_points_against: 0, ...st },
    });
    const dec = { method: 'Minor Decision', period: 3 };
    const team = [
        // Quick pins: never taken down, but only 3 periods on the mat.
        b('Quick'), b('Quick'), b('Quick'),
        // 9 periods, taken down once.
        b('Steady', dec, { takedowns_against: 1 }), b('Steady', dec), b('Steady', dec),
        // 9 periods, never taken down: leads both defense boards.
        b('Wall', dec), b('Wall', dec), b('Wall', dec, { nearfall_points_against: 2 }),
        // Taken down 4 times, 3 of them by one opponent in one bout, and pinned once.
        b('Tough', { ...dec, oppName: 'J. Big', oppSchool: 'Franklin' }, { takedowns_against: 3, takedowns_for: 5 }),
        b('Tough', { ...dec, oppName: 'A. Small', oppSchool: 'Dundalk' }, { takedowns_against: 1, takedowns_for: 5 }),
        b('Tough', { result: 'Loss', method: 'Pin', period: 2, oppName: 'Z. Other', oppSchool: 'Carver', events: [ev('t', 'T3')] }, { takedowns_for: 0 }),
        // Too few bouts to be ranked, but J. Big took Shorty down too.
        b('Shorty', { ...dec, oppName: 'J. Big', oppSchool: 'Franklin' }, { takedowns_against: 1 }),
    ];
    const L = leaderBoards(team, 3);
    const measure = (list, mid) => list.find((m) => m.id === mid);

    it('ranks never taken down by time on the mat', () => {
        const m = measure(L.defense, 'never-taken-down');
        expect(m.leaders.map((p) => p.name)).toEqual(['Wall']);
        expect(m.leaders[0].value).toBe('3 bouts, 9 periods');
        expect(m.close.map((p) => p.name)).toEqual(['Quick']);
    });

    it('needs enough periods for the takedown rate', () => {
        const m = measure(L.defense, 'takedowns-given-up');
        expect(m.leaders.map((p) => p.name)).toEqual(['Wall']);
        expect(m.close.map((p) => p.name)).toEqual(['Steady', 'Tough']);
        expect(m.close[0].value).toBe('0.33 (1 in 9 periods)');
        // Quick has 3 periods, under the minimum.
        expect([...m.leaders, ...m.close].map((p) => p.name)).not.toContain('Quick');
    });

    it("leaves near fall given up and pins out of never turned", () => {
        const names = (m) => [...m.leaders, ...m.close].map((p) => p.name);
        const m = measure(L.defense, 'never-turned');
        expect(names(m)).not.toContain('Wall');
        expect(names(m)).not.toContain('Tough');
        expect(m.leaders.map((p) => p.name)).toEqual(['Steady']);
    });

    it('lets a tie share the lead', () => {
        const m = measure(L.offense, 'bonus-streak');
        // Quick's three pins in a row; Tough's last bout was a loss.
        expect(m.leaders.map((p) => p.name)).toEqual(['Quick']);
        const most = measure(L.offense, 'takedowns');
        expect(most.leaders).toEqual([{ id: 'Tough', name: 'Tough', value: '10 in 3 bouts' }]);
    });

    it('tells who took them down, with the school', () => {
        expect(L.stories.map((s) => s.text)).toEqual([
            'Tough: taken down 4 times, 3 of them by J. Big (Franklin) in one bout, and once in the other 2 bouts.',
            'J. Big (Franklin) is the only opponent to take down more than one of ours: Shorty and Tough.',
        ]);
    });

    it("leaves out a bout without a breakdown, and the page's teams carry their boards", () => {
        const noBreakdown = leaderBoards([b('Ghost', { hasBreakdown: false }), b('Ghost', { hasBreakdown: false }), b('Ghost', { hasBreakdown: false })], 3);
        expect(noBreakdown.defense).toEqual([]);
        const data = seasonInsights({ regularSeason, individual, teamMatches, sheets, season: SEASON });
        expect(data.teams.varsity.leaders.min).toBe(3);
        expect(TEAMS.girls.leaders).toBe('Queens');
    });
});

describe('format and freshness', () => {
    it('writes records and signed numbers', () => {
        expect(rec({ w: 43, l: 24 })).toBe('43–24');
        expect(signed1(1.8125)).toBe('+1.8');
        expect(signed1(-1.4)).toBe('−1.4');
        expect(meetName({ kind: 'duals', opponents: ['A', 'B', 'C'] })).toBe('3 duals');
    });

    it('changes the sheet-list fingerprint when a sheet is recorded', () => {
        const before = [{ scoresheet_id: 1, status: 'Submitted', committed_at: null }];
        const after = [{ scoresheet_id: 1, status: 'Committed', committed_at: '2026-12-16T02:17:11.000Z' }];
        expect(sheetListSignature(before)).not.toBe(sheetListSignature(after));
        expect(sheetListSignature([...after].reverse())).toBe(sheetListSignature(after));
    });
});
