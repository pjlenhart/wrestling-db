/**
 * Loading what the Insights page needs, and keeping it current.
 *
 * The bout lists come from the same public endpoints as the rest of the site.
 * Scoring order is only in each scoresheet's events, one request per sheet, so
 * the events are cached in localStorage under the sheet's id and its
 * committed_at: a recorded sheet is fetched once, and again only if it is
 * recorded again. The page then watches the scoresheet list (small) and
 * reloads when a sheet is added or recorded.
 */
import { getIndividualMatches, getRegularSeasonMatches } from '../services/matchService';
import { getTeamMatches } from '../services/teamMatchService';
import { getScoresheet, getScoresheets } from '../LiveScoresheet/services/scoresheetApi';
import { trimSheet } from './insights';

const CACHE_KEY = 'insights.sheets.v1';
const PARALLEL = 6;

const readCache = () => {
    try {
        return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    } catch (e) {
        return {};
    }
};

const writeCache = (cache) => {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch (e) {
        // Storage full or blocked: the page still works, it just refetches.
    }
};

/**
 * A fingerprint of the scoresheet list. It changes when a sheet is submitted,
 * recorded, re-recorded or deleted, which is when the numbers can change.
 */
export function sheetListSignature(list = []) {
    return list
        .map((s) => `${s.scoresheet_id}:${s.status}:${s.committed_at || ''}`)
        .sort()
        .join('|');
}

/** The scoresheet list and its fingerprint. */
export async function loadSheetList() {
    const { data } = await getScoresheets();
    const list = Array.isArray(data) ? data : [];
    return { list, signature: sheetListSignature(list) };
}

/** Fetch `ids` a few at a time. */
async function fetchSheets(ids) {
    const out = [];
    let next = 0;
    const worker = async () => {
        while (next < ids.length) {
            const id = ids[next];
            next += 1;
            try {
                const { data } = await getScoresheet(id);
                out.push(trimSheet(data));
            } catch (e) {
                // One unreadable sheet costs its bouts' events, not the page.
                console.error(`Insights: scoresheet ${id} failed to load`, e);
            }
        }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL, ids.length) }, worker));
    return out;
}

/**
 * Everything for `season`: { regularSeason, individual, teamMatches, sheets,
 * signature }. `sheets` maps scoresheet id to its trimmed bouts.
 */
export async function loadInsightsData(season) {
    const [rs, ind, tm, sheetList] = await Promise.all([
        getRegularSeasonMatches(),
        getIndividualMatches(),
        getTeamMatches(),
        loadSheetList(),
    ]);
    const regularSeason = rs?.data || [];
    const individual = ind?.data || [];
    const teamMatches = tm?.data || [];

    const committed = new Map(sheetList.list.map((s) => [s.scoresheet_id, s.committed_at || '']));
    const needed = new Set();
    [...regularSeason, ...individual].forEach((m) => {
        if (m.season === season && m.scoresheet_id) needed.add(m.scoresheet_id);
    });

    const cache = readCache();
    const fresh = {};
    const missing = [];
    needed.forEach((id) => {
        const hit = cache[id];
        if (hit && hit.committedAt === (committed.get(id) || '')) fresh[id] = hit;
        else missing.push(id);
    });
    (await fetchSheets(missing)).forEach((sheet) => {
        fresh[sheet.id] = { ...sheet, committedAt: committed.get(sheet.id) || '' };
    });
    writeCache(fresh);

    return { regularSeason, individual, teamMatches, sheets: fresh, signature: sheetList.signature };
}
