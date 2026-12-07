import {
    DIVISION_BOYS,
    DIVISION_GIRLS,
    GIRLS_WEIGHT_CLASSES,
    WEIGHT_CLASSES,
    boutOrder,
    divisionOf,
    parseWeightKey,
    weightKey,
} from './liveBout';
import { createDraft, createTournamentDraft, nextTournamentBout } from '../storage/draftStore';

describe('boys and girls weight classes', () => {
    test('the girls ladder is the fourteen MPSSAA girls weights', () => {
        expect(GIRLS_WEIGHT_CLASSES).toEqual([100, 105, 110, 115, 120, 125, 130, 135, 140, 145, 155, 170, 190, 235]);
    });

    test('a girls dual runs the girls ladder, from the draw or from 100', () => {
        expect(boutOrder(null, DIVISION_GIRLS)).toEqual(GIRLS_WEIGHT_CLASSES);
        expect(boutOrder(155, DIVISION_GIRLS)).toEqual([155, 170, 190, 235, 100, 105, 110, 115, 120, 125, 130, 135, 140, 145]);
    });

    test('a boys dual is unchanged', () => {
        expect(boutOrder(null)).toEqual(WEIGHT_CLASSES);
        expect(boutOrder(157)[0]).toBe(157);
        expect(boutOrder(157)).toHaveLength(14);
    });

    test('a shared weight keeps the ladder it was picked from', () => {
        expect(parseWeightKey(weightKey(DIVISION_GIRLS, 120))).toEqual({ division: DIVISION_GIRLS, weight: 120 });
        expect(parseWeightKey(weightKey(DIVISION_BOYS, 120))).toEqual({ division: DIVISION_BOYS, weight: 120 });
        expect(weightKey(DIVISION_GIRLS, 190)).not.toBe(weightKey(DIVISION_BOYS, 190));
    });

    test('a sheet saved before divisions existed is read as the boys’, unless its weight is girls-only', () => {
        expect(divisionOf(undefined, 120)).toBe(DIVISION_BOYS);
        expect(divisionOf(undefined, 106)).toBe(DIVISION_BOYS);
        expect(divisionOf(undefined, 235)).toBe(DIVISION_GIRLS);
        expect(weightKey(undefined, 235)).toBe('girls:235');
    });

    test('a girls dual draft lays out all fourteen girls bouts', () => {
        const draft = createDraft({ matchDate: '2027-01-08', opponentSchool: 'Dulaney', division: DIVISION_GIRLS, startingWeight: 130 });
        expect(draft.division).toBe(DIVISION_GIRLS);
        expect(draft.bouts.map((b) => b.weight)).toEqual(boutOrder(130, DIVISION_GIRLS));
    });

    test('a tournament bout keeps its division, and the next bout carries it', () => {
        const draft = createTournamentDraft({ tournament: 'Girls Invitational', matchDate: '2027-01-09', weight: 120, division: DIVISION_GIRLS });
        expect(draft.bout).toMatchObject({ weight: 120, division: DIVISION_GIRLS });
        expect(nextTournamentBout(draft)).toMatchObject({ weight: 120, division: DIVISION_GIRLS });
    });
});
