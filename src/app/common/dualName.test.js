import { dualName, teamMatchName } from './dualName';
import { dualSheetFromServer } from '../LiveScoresheet/services/scoresheetApi';

describe('naming a dual', () => {
    test('the division always, JV only when it is', () => {
        expect(dualName('Carver', 'girls', 'varsity')).toBe('Carver (Girls)');
        expect(dualName('Carver', 'boys', 'jv')).toBe('Carver (Boys JV)');
    });

    test('team matches from the API', () => {
        expect(teamMatchName({ opponent_school: 'Carver', division: 'Boys', level: 'Varsity' })).toBe('Carver (Boys)');
        expect(teamMatchName({ opponent_school: 'Carver', division: 'Girls', level: 'JV' })).toBe('Carver (Girls JV)');
    });

    test('a team match from an API that has no division is named as before', () => {
        expect(teamMatchName({ opponent_school: 'Carver' })).toBe('Carver');
    });
});

describe('a stored dual', () => {
    test('keeps its division and level', () => {
        const sheet = dualSheetFromServer({ scoresheet_id: 85, division: 'Girls', level: 'JV', bouts: [{ weight: 120 }] });
        expect(sheet.division).toBe('girls');
        expect(sheet.level).toBe('jv');
    });

    test('with none stored, takes the division from any girls-only weight', () => {
        const sheet = dualSheetFromServer({ scoresheet_id: 85, bouts: [{ weight: 120 }, { weight: 125 }] });
        expect(sheet.division).toBe('girls');
        expect(sheet.level).toBe('varsity');
    });
});
