import { HOME, NAV_GROUPS, isActive } from './navItems';

const item = (link) => NAV_GROUPS.flatMap((g) => g.items).find((i) => i.link === link);

describe('isActive', () => {
    it('marks Home for the root and /home only', () => {
        expect(isActive(HOME, '/')).toBe(true);
        expect(isActive(HOME, '/home')).toBe(true);
        expect(isActive(HOME, '/homework')).toBe(false);
    });

    it('keeps a section lit on its sub-pages', () => {
        expect(isActive(item('/seasons'), '/seasons/2025-2026')).toBe(true);
        expect(isActive(item('/scoresheet'), '/scoresheet/tournament/12')).toBe(true);
        expect(isActive(item('/wrestlers'), '/wrestlers/')).toBe(true);
        expect(isActive(item('/matches'), '/matchPlaylists')).toBe(false);
    });

    it('names the dual meets page Dual Meets', () => {
        expect(item('/matches').display).toBe('Dual Meets');
        expect(item('/insights').display).toBe('Insights');
    });
});
