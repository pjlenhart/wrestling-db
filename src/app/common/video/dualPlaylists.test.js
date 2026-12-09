import { matchDualPlaylists, playlistDual, teamMatchDual } from './dualPlaylists';

const playlist = (name, list) => ({ name, url: `https://www.youtube.com/playlist?list=${list}&si=x` });
const dual = (team_match_id, date, opponent_school) => ({
    team_match_id,
    match_date: `${date}T00:00:00.000Z`,
    opponent_school,
});

describe('playlistDual', () => {
    it('reads the opponent and tag from a playlist name', () => {
        expect(playlistDual('2026-12-08-Carver-Girls')).toEqual(['carver', 'girls']);
        expect(playlistDual('2026-12-08-Overlea-Boys')).toEqual(['overlea', '']);
        expect(playlistDual('2026-12-08-Carver-JV')).toEqual(['carver', 'jv']);
        expect(playlistDual('2026-01-17-HGDuals-09-HavreDeGrace')).toEqual(['havredegrace', '']);
    });
});

describe('teamMatchDual', () => {
    it('reads the school and tag from a team match name', () => {
        expect(teamMatchDual('Carver (Girls)')).toEqual(['carver', 'girls']);
        expect(teamMatchDual('Carver (JV)')).toEqual(['carver', 'jv']);
        expect(teamMatchDual('Havre de Grace')).toEqual(['havredegrace', '']);
    });
});

describe('matchDualPlaylists', () => {
    const duals = [
        dual(155, '2026-12-08', 'Overlea'),
        dual(156, '2026-12-08', 'Carver (Girls)'),
        dual(157, '2026-12-08', 'Overlea (Girls)'),
        dual(149, '2026-01-17', 'Havre de Grace'),
        dual(160, '2026-12-10', 'Dulaney'),
    ];

    it('links each dual playlist to the dual on its date, opponent and tag', () => {
        const playlists = [
            playlist('2026-12-08-Overlea-Girls', 'PLog'),
            playlist('2026-12-08-Overlea-Boys', 'PLob'),
            playlist('2026-12-08-Carver-Girls', 'PLcg'),
            playlist('2026-01-17-HGDuals-09-HavreDeGrace', 'PLhg'),
        ];
        expect(matchDualPlaylists(playlists, duals)).toEqual({ 155: 'PLob', 156: 'PLcg', 157: 'PLog', 149: 'PLhg' });
    });

    it('leaves out tournaments, the Cadets, and playlists with no dual on record', () => {
        const playlists = [
            playlist('2025-12-05-Knightmare-Day-01', 'PLk1'),
            playlist('2026-09-10-Cadets', 'PLcad'),
            playlist('2026-02-21-BCPS-County', 'PLcounty'),
            playlist('2026-12-10-Carver', 'PLnone'),
            { name: '2026-12-10-Dulaney', url: 'not a playlist link' },
        ];
        expect(matchDualPlaylists(playlists, duals)).toEqual({});
    });

    it('leaves a playlist that fits two duals unlinked', () => {
        const twins = [dual(1, '2026-12-08', 'Carver'), dual(2, '2026-12-08', 'Carver Vo-Tech')];
        expect(matchDualPlaylists([playlist('2026-12-08-Carver', 'PLc')], twins)).toEqual({});
    });

    it('copes with no playlists', () => {
        expect(matchDualPlaylists(undefined, duals)).toEqual({});
    });
});
