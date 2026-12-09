import { dualName, untagged } from './dualName';
import { dualSheetFromServer } from '../LiveScoresheet/services/scoresheetApi';

describe('naming a dual', () => {
    test('boys varsity is the bare name; girls and JV are tagged', () => {
        expect(dualName('Carver', 'boys', 'varsity')).toBe('Carver');
        expect(dualName('Carver', 'girls', 'varsity')).toBe('Carver (Girls)');
        expect(dualName('Carver', 'boys', 'jv')).toBe('Carver (JV)');
    });

    test('there is no girls JV', () => {
        expect(dualName('Carver', 'girls', 'jv')).toBe('Carver (Girls)');
    });

    test('a name that already has its tag keeps it, once', () => {
        expect(dualName('Carver (Girls)')).toBe('Carver (Girls)');
        expect(dualName('Carver (JV)')).toBe('Carver (JV)');
        expect(untagged('Carver (JV)')).toBe('Carver');
    });
});

describe('a stored dual', () => {
    test('reads its division and level from its tagged name', () => {
        const sheet = dualSheetFromServer({ scoresheet_id: 90, opponent_school: 'Carver (JV)', bouts: [{ weight: 106 }] });
        expect(sheet.division).toBe('boys');
        expect(sheet.level).toBe('jv');
    });

    test('with no tag, takes the division from any girls-only weight', () => {
        const sheet = dualSheetFromServer({ scoresheet_id: 85, opponent_school: 'Carver', bouts: [{ weight: 120 }, { weight: 125 }] });
        expect(sheet.division).toBe('girls');
        expect(sheet.level).toBe('varsity');
    });
});
