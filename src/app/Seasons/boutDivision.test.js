import {
    DIVISION_BOYS,
    DIVISION_COMBINED,
    DIVISION_GIRLS,
    boutDivisionClassifier,
    inDivision,
} from './boutDivision';

const bout = (wrestler_id, season, weight_class, team_match_id = 24) => ({
    wrestler_id,
    season,
    weight_class,
    team_match_id,
});

describe('which division a bout was in', () => {
    test('from 2026-2027, a weight only one ladder has decides it', () => {
        const ryleigh = bout(87, '2026-2027', 135);
        const luka = bout(52, '2026-2027', 144);
        const divisionOf = boutDivisionClassifier([], [ryleigh, luka]);

        expect(divisionOf(ryleigh)).toBe(DIVISION_GIRLS);
        expect(divisionOf(luka)).toBe(DIVISION_BOYS);
    });

    test('a tournament bout at 120 or 190 is a girls bout only if she wrestled a girls-only weight that season', () => {
        const braylon = bout(1, '2026-2027', 120);
        const girlAt120 = bout(2, '2026-2027', 120);
        const sameGirlAt115 = bout(2, '2026-2027', 115);
        const divisionOf = boutDivisionClassifier([], [braylon, girlAt120, sameGirlAt115]);

        expect(divisionOf(braylon)).toBe(DIVISION_BOYS);
        expect(divisionOf(girlAt120)).toBe(DIVISION_GIRLS);
    });

    test("a dual bout at 120 or 190 follows the rest of its dual", () => {
        const girlsDual = [bout(10, '2026-2027', 100, 300), bout(11, '2026-2027', 120, 300)];
        const boysDual = [bout(12, '2026-2027', 113, 301), bout(13, '2026-2027', 120, 301)];
        const divisionOf = boutDivisionClassifier([...girlsDual, ...boysDual], []);

        expect(divisionOf(girlsDual[1])).toBe(DIVISION_GIRLS);
        expect(divisionOf(boysDual[1])).toBe(DIVISION_BOYS);
    });

    test("in 2025-2026 the girls' bouts are the ones that season's girls wrestled", () => {
        const sofia = bout(90, '2025-2026', 140);
        const avery = bout(88, '2025-2026', 120);
        const boy = bout(52, '2025-2026', 138);
        const divisionOf = boutDivisionClassifier([], [sofia, avery, boy]);

        expect(divisionOf(sofia)).toBe(DIVISION_GIRLS);
        expect(divisionOf(avery)).toBe(DIVISION_GIRLS);
        expect(divisionOf(boy)).toBe(DIVISION_BOYS);
    });

    test("before the ladders, a listed girl's bout is a girls bout only at a girls weight", () => {
        const alisonTournament = bout(13, '2021-2022', 130);
        const alisonBoysLineup = bout(13, '2021-2022', 126, 40);
        const divisionOf = boutDivisionClassifier([alisonBoysLineup], [alisonTournament]);

        expect(divisionOf(alisonTournament)).toBe(DIVISION_GIRLS);
        expect(divisionOf(alisonBoysLineup)).toBe(DIVISION_BOYS);
    });

    test('anybody not listed counts as boys before the ladders, even at weights only the girls have now', () => {
        const old145 = bout(5, '2022-2023', 145);
        expect(boutDivisionClassifier([], [old145])(old145)).toBe(DIVISION_BOYS);
    });

    test('Combined keeps every bout; Boys and Girls split them with none left over', () => {
        const all = [bout(87, '2026-2027', 135), bout(52, '2026-2027', 144), bout(1, '2026-2027', 120)];
        const divisionOf = boutDivisionClassifier([], all);
        const girls = inDivision(all, DIVISION_GIRLS, divisionOf);
        const boys = inDivision(all, DIVISION_BOYS, divisionOf);

        expect(inDivision(all, DIVISION_COMBINED, divisionOf)).toBe(all);
        expect(girls).toHaveLength(1);
        expect(boys).toHaveLength(2);
    });
});
