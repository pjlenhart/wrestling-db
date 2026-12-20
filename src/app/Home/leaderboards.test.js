import { careerBoard, compareRecords, PAST_CAREERS, recordScore, seasonBoards } from './leaderboards';

const SEASON = '2026-2027';
let nextId = 1;
const bout = (wrestler, result, extra = {}) => ({
    match_id: nextId++,
    wrestler_id: wrestler.id,
    wrestler_name: wrestler.name,
    match_result: result,
    season: SEASON,
    weight_class: 144,
    team_match_id: 1,
    match_stats: { method_of_result: 'Minor Decision' },
    ...extra,
});
const wins = (wrestler, n, extra) => [...Array(n)].map(() => bout(wrestler, 'Win', extra));
const losses = (wrestler, n, extra) => [...Array(n)].map(() => bout(wrestler, 'Loss', extra));
const line = (name, w, l) => ({ name, wins: w, losses: l });

describe('ranking records', () => {
    test('11-1 is above 2-0, and an undefeated 8-0 is above 11-1', () => {
        const ranked = [line('A', 2, 0), line('B', 11, 1), line('C', 8, 0), line('D', 20, 5)].sort(
            compareRecords,
        );
        expect(ranked.map((r) => r.name)).toEqual(['C', 'B', 'D', 'A']);
    });

    test('lots of wins does not beat a much better percentage', () => {
        expect(recordScore(12, 10)).toBeLessThan(recordScore(6, 0));
    });

    test('equal scores go to the one with more wins, then fewer losses', () => {
        expect([line('A', 3, 1), line('B', 3, 1), line('C', 0, 0)].sort(compareRecords)[0].name).toBe('A');
        expect(recordScore(0, 0)).toBe(0);
    });
});

describe('season boards', () => {
    const keaton = { id: 1, name: 'Keaton B' };
    const locklin = { id: 2, name: 'Locklin P' };
    const ryleigh = { id: 3, name: 'Ryleigh D' };
    const teamMatches = [
        { team_match_id: 1, opponent_school: 'Carver' },
        { team_match_id: 2, opponent_school: 'Dundalk (JV)' },
        { team_match_id: 3, opponent_school: 'Carver (Girls)' },
    ];
    const pin = { match_stats: { method_of_result: 'Pin' } };

    const regularSeason = [
        ...wins(keaton, 3, pin),
        ...wins(keaton, 1, { team_match_id: 2 }), // Keaton's JV bout
        ...wins(locklin, 2, { team_match_id: 2, ...pin }),
        ...losses(locklin, 1, { team_match_id: 2 }),
        ...wins(ryleigh, 2, { team_match_id: 3, weight_class: 135, ...pin }),
        bout(keaton, 'Win', { season: '2025-2026', ...pin }), // last season
    ];
    const individual = [
        bout(locklin, 'Win', { match_stats: { method_of_result: 'Pin', tournament: 'BCPS JV Invitational' } }),
        bout(keaton, 'Loss', { match_stats: { method_of_result: 'Pin', tournament: 'Parkville Knightmare Invitational' } }),
        bout(ryleigh, 'Win', { weight_class: 140, match_stats: { method_of_result: 'Pin', tournament: 'Parkville Knightmare Invitational' } }),
    ];
    const boards = seasonBoards({ regularSeason, individual, teamMatches, season: SEASON });

    test('each bout goes on the board of the team it was wrestled for', () => {
        expect(boards.varsityRecords.map((w) => [w.name, w.wins, w.losses, w.pins])).toEqual([
            ['Keaton B', 3, 1, 3],
        ]);
        expect(boards.jvRecords.map((w) => [w.name, w.wins, w.losses])).toEqual([
            ['Locklin P', 3, 1],
            ['Keaton B', 1, 0],
        ]);
        expect(boards.girlsRecords.map((w) => [w.name, w.wins, w.losses])).toEqual([['Ryleigh D', 3, 0]]);
    });

    test('pin leaders are by team: varsity boys, JV, girls', () => {
        expect(boards.varsityPins.map((w) => [w.name, w.pins])).toEqual([['Keaton B', 3]]);
        expect(boards.jvPins.map((w) => [w.name, w.pins])).toEqual([['Locklin P', 3]]);
        expect(boards.girlsPins.map((w) => [w.name, w.pins])).toEqual([['Ryleigh D', 3]]);
    });

    test('the tech fall board takes every team, most tech falls first', () => {
        const tech = { match_stats: { method_of_result: 'Tech Fall' } };
        const tf = seasonBoards({
            regularSeason: [
                ...regularSeason,
                ...wins(keaton, 1, tech),
                ...wins(locklin, 2, { team_match_id: 2, ...tech }),
                ...wins(ryleigh, 1, { team_match_id: 3, weight_class: 135, ...tech }),
                bout(ryleigh, 'Win', { season: '2025-2026', ...tech }), // last season
            ],
            individual,
            teamMatches,
            season: SEASON,
        }).techFalls;
        expect(tf.map((w) => [w.name, w.techFalls, w.wins, w.losses])).toEqual([
            ['Locklin P', 2, 5, 1],
            ['Ryleigh D', 1, 4, 0], // 4-0 beats Keaton's 5-1
            ['Keaton B', 1, 5, 1],
        ]);
        expect(boards.techFalls).toEqual([]);
    });
});

describe('best records all time', () => {
    const row = (id, name, season, wins, losses, extra = {}) => ({
        wrestler_id: id,
        wrestler_name: name,
        season,
        wins: String(wins),
        losses: String(losses),
        wins_by_pin: '0',
        wins_by_tech_fall: '0',
        wins_by_major_decision: '0',
        team_points_earned: '0',
        ...extra,
    });
    const stats = [
        row(1, 'Jacob B', 'Career', 98, 44, { wins_by_pin: '43', team_points_earned: '433' }),
        row(1, 'Jacob B', '2021-2022', 20, 10),
        row(1, 'Jacob B', '2024-2025', 30, 10),
        row(1, 'Jacob B', null, 2, 1), // off-season bouts: not a season
        row(2, 'Nick T', 'Career', 72, 31, { wins_by_tech_fall: '22' }),
        row(2, 'Nick T', '2023-2024', 20, 10),
        row(2, 'Nick T', '2026-2027', 9, 2),
        row(3, 'Ryan D', 'Career', 72, 24),
    ];
    const board = careerBoard(stats, '2026-2027');

    test('most career wins first, then fewer losses', () => {
        expect(board.map((w) => w.name)).toEqual(['John Narlis', 'Jacob B', 'Ryan D', 'Nick T']);
    });

    test('John Narlis, from before the database, leads on wins alone', () => {
        expect(board[0]).toMatchObject({
            id: 'past-narlis',
            wins: 115,
            losses: null,
            pins: null,
            past: true,
            classOf: 1999,
            active: false,
        });
    });

    test('a past career takes a place in the top five', () => {
        const many = [1, 2, 3, 4, 5, 6].map((id) => row(id, `W${id}`, 'Career', 50 + id, 10));
        const top = careerBoard(many, '2026-2027');
        expect(top).toHaveLength(5);
        expect(top.map((w) => w.name)).toEqual(['John Narlis', 'W6', 'W5', 'W4', 'W3']);
    });

    test('on equal wins, a known loss count comes before an unknown one', () => {
        const tied = careerBoard([row(9, 'Zed Z', 'Career', PAST_CAREERS[0].wins, 40)], '2026-2027');
        expect(tied.map((w) => w.name)).toEqual(['Zed Z', 'John Narlis']);
    });

    test('each career carries its bonus wins and the seasons it spans', () => {
        expect(board[1]).toMatchObject({
            wins: 98,
            losses: 44,
            pins: 43,
            teamPoints: 433,
            seasons: 2,
            firstYear: 2021,
            lastYear: 2025,
            active: false,
        });
        expect(board[3]).toMatchObject({ techFalls: 22, seasons: 2, firstYear: 2023, active: true });
        expect(board[2]).toMatchObject({ seasons: 0, firstYear: null, active: false });
    });
});
