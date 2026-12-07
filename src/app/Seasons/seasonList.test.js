import { currentSeasonStart, seasonLabels } from './seasonList';

describe('the Seasons page cards', () => {
    test('in December 2026 the current season is 2026-2027, with every season back to 2021-2022', () => {
        expect(seasonLabels(new Date(2026, 11, 6))).toEqual([
            '2026-2027',
            '2025-2026',
            '2024-2025',
            '2023-2024',
            '2022-2023',
            '2021-2022',
        ]);
    });

    test('a season stays current through March and the off-season, until November 1', () => {
        expect(currentSeasonStart(new Date(2027, 2, 31))).toBe(2026);
        expect(currentSeasonStart(new Date(2027, 9, 31))).toBe(2026);
        expect(currentSeasonStart(new Date(2027, 10, 1))).toBe(2027);
    });
});
