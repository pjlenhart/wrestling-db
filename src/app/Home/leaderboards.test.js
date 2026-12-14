import { compareRecords, recordScore, seasonBoards } from './leaderboards';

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
        expect(boards.varsityRecords).toEqual([{ id: 1, name: 'Keaton B', wins: 3, losses: 1, pins: 3 }]);
        expect(boards.jvRecords.map((w) => [w.name, w.wins, w.losses])).toEqual([
            ['Locklin P', 3, 1],
            ['Keaton B', 1, 0],
        ]);
        expect(boards.girlsRecords.map((w) => [w.name, w.wins, w.losses])).toEqual([['Ryleigh D', 3, 0]]);
    });

    test('pin leaders are boys (varsity and JV together) and girls', () => {
        expect(boards.boysPins.map((w) => [w.name, w.pins])).toEqual([
            ['Keaton B', 3],
            ['Locklin P', 3],
        ]);
        expect(boards.girlsPins.map((w) => [w.name, w.pins])).toEqual([['Ryleigh D', 3]]);
    });
});
