// Lines up each dual on record with its playlist on the Match Playlists page,
// live, so a dual scored today gets its film link without a rebuild.
//
// These are the rules reel-tools uses (`reel.py site-videos`, dual_playlists):
// a dual playlist is named "YYYY-MM-DD-[Event-NN-]Opponent[-Boys|-Girls|-JV]".
// It belongs to the team match on that date whose opponent starts with (or
// contains) the opponent word, and whose tag is the playlist's: the site records
// a girls' dual as "Carver (Girls)", a boys' JV dual as "Carver (JV)", and boys
// varsity as the bare name. Bout-by-bout links still come from the script.

const PLAYLIST_TAGS = ['girls', 'boys', 'jv'];
const TEAM_MATCH_TAG = /^(.*?)\s*\((girls|jv)\)\s*$/i;
const PLAYLIST_ID = /[?&]list=([\w-]+)/;
const TOURNAMENT_DAY = /Day-0*\d+/i; // one playlist per tournament day, not a dual
const OTHER_TEAM = /cadet/i; // the Cadets club's film shares the page

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** [opponent, tag] for a playlist name: "2026-12-08-Carver-Girls" -> ['carver', 'girls']. */
export const playlistDual = (name) => {
    const words = name.slice(11).split('-');
    const tags = new Set();
    while (words.length > 1 && PLAYLIST_TAGS.includes(words[words.length - 1].toLowerCase())) {
        tags.add(words.pop().toLowerCase());
    }
    const tag = tags.has('girls') ? 'girls' : tags.has('jv') ? 'jv' : '';
    return [norm(words[words.length - 1]), tag];
};

/** [school, tag] for a team match: "Carver (Girls)" -> ['carver', 'girls']. */
export const teamMatchDual = (opponentSchool) => {
    const m = TEAM_MATCH_TAG.exec(opponentSchool || '');
    return m ? [norm(m[1]), m[2].toLowerCase()] : [norm(opponentSchool), ''];
};

const fitsOpponent = (opp, school) => Boolean(opp) && (school.startsWith(opp) || school.includes(opp));

/**
 * team_match_id -> YouTube playlist id, for the playlists that film one dual.
 *
 * A playlist that fits no dual (a tournament, or a dual not scored yet) or more
 * than one is left out.
 */
export const matchDualPlaylists = (playlists, teamMatches) => {
    const out = {};
    for (const p of playlists || []) {
        const name = p?.name || '';
        if (!/^\d{4}-\d{2}-\d{2}-/.test(name) || TOURNAMENT_DAY.test(name) || OTHER_TEAM.test(name)) continue;
        const id = PLAYLIST_ID.exec(p.url || '');
        if (!id) continue;
        const [opp, tag] = playlistDual(name);
        const hits = (teamMatches || []).filter((t) => {
            const [school, schoolTag] = teamMatchDual(t.opponent_school);
            return (
                String(t.match_date || '').slice(0, 10) === name.slice(0, 10) &&
                fitsOpponent(opp, school) &&
                schoolTag === tag
            );
        });
        if (hits.length === 1) out[hits[0].team_match_id] = id[1];
    }
    return out;
};
