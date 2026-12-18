/**
 * The scoresheet API.
 *
 * In-progress duals live on the device and never reach the server. Submitting
 * is what publishes one -- and only then can it be read back from anywhere,
 * which is why the list has to come from both places.
 */

import http from '../../services/httpService';
import { dualDivisionOf, levelOf } from '../scoring/liveBout';
import { tagOf } from '../../common/dualName';
import { authHeader } from './scoresheetAuth';

const apiEndpoint = '/wrestling-api/scoresheets';

/** Submitted sheets, newest first. Public -- no token needed. */
export async function getScoresheets() {
    return http.get(`${apiEndpoint}/`);
}

export async function getScoresheet(id) {
    return http.get(`${apiEndpoint}/${id}`);
}

/** What a dual sends, new or corrected. */
const dualPayload = (draft) => ({
    matchDate: draft.matchDate,
    opponentSchool: draft.opponentSchool,
    opponentSchoolId: draft.opponentSchoolId,
    venue: draft.venue,
    startingWeight: draft.startingWeight,
    // The server tags the opponent's name with these: 'Carver (Girls)',
    // 'Carver (JV)'. A draft from before there were two ladders has no
    // division; the weights say which it is.
    division: dualDivisionOf(draft.division, draft.bouts),
    level: levelOf(draft.level),
    bouts: draft.bouts,
    officialOurScore: draft.officialOurScore,
    officialOpponentScore: draft.officialOpponentScore,
    // 'ours' or 'theirs' when the bouts tie: the winner's extra point.
    tiebreakWinner: draft.tiebreakWinner || null,
});

/**
 * Submit a finished dual.
 *
 * Only the marks are sent. Every number that lands in the database is derived
 * again on the server -- what the screen showed while scoring is a convenience,
 * not evidence.
 */
export async function submitScoresheet(draft) {
    return http.post(`${apiEndpoint}/`, dualPayload(draft), { headers: authHeader() });
}

/**
 * Save a corrected dual over stored sheet `id`.
 *
 * A recorded dual is rewritten in place on the server -- the team match and
 * its bouts keep their ids -- or not at all.
 */
export async function updateScoresheet(id, draft) {
    return http.put(`${apiEndpoint}/${id}`, dualPayload(draft), { headers: authHeader() });
}

/**
 * Submit a finished tournament bout.
 *
 * The same rule as a dual: only the marks, or the quick result as typed, are
 * sent. What gets recorded is derived again on the server.
 */
const tournamentPayload = (draft) => ({
    tournament: draft.tournament,
    matchDate: draft.matchDate,
    opponentSchool: draft.opponentSchool,
    opponentSchoolId: draft.opponentSchoolId,
    bout: draft.bout,
});

export async function submitTournamentBout(draft) {
    return http.post(`${apiEndpoint}/tournament`, tournamentPayload(draft), { headers: authHeader() });
}

/** Save a corrected tournament bout over stored sheet `id`. It keeps its match id. */
export async function updateTournamentSheet(id, draft) {
    return http.put(`${apiEndpoint}/${id}`, tournamentPayload(draft), { headers: authHeader() });
}

/**
 * Retry the match-table write for a sheet that was stored but not recorded.
 *
 * `{ rematch: true }` records a tournament bout the server held back because
 * the same wrestler already beat or lost to the same opponent that day.
 */
export async function commitScoresheet(id, { rematch = false } = {}) {
    return http.post(`${apiEndpoint}/${id}/commit`, rematch ? { rematch: true } : {}, { headers: authHeader() });
}

/** The server's code for a tournament bout that matches one already on record. */
export const ALREADY_RECORDED = 'already_recorded';

export async function deleteScoresheet(id) {
    return http.delete(`${apiEndpoint}/${id}`, { headers: authHeader() });
}

/** A stored dual, shaped like the draft the workspace already knows how to render. */
export const dualSheetFromServer = (row) => ({
    id: String(row.scoresheet_id),
    matchDate: String(row.match_date || '').slice(0, 10),
    opponentSchool: row.opponent_school,
    opponentSchoolId: row.school_id,
    venue: row.venue,
    startingWeight: row.starting_weight,
    // The stored name carries the tag; an older sheet's weights still say girls.
    division: dualDivisionOf(tagOf(row.opponent_school).division, row.bouts),
    level: levelOf(tagOf(row.opponent_school).level),
    status: row.status,
    bouts: row.bouts || [],
    officialOurScore: row.official_our_score,
    officialOpponentScore: row.official_opponent_score,
    // What was recorded, tiebreaker point included: the bouts cannot show it.
    storedOurScore: row.our_score,
    storedOpponentScore: row.opponent_score,
    report: row.report,
    teamMatchId: row.team_match_id,
});

/**
 * A stored tournament sheet, shaped like its draft.
 *
 * The tournament's name is kept inside the one stored bout, so it is lifted
 * back out to sit beside the date where the draft keeps it.
 */
export const tournamentSheetFromServer = (row) => {
    const { tournament, ...bout } = (row.bouts && row.bouts[0]) || {};
    return {
        id: String(row.scoresheet_id),
        kind: row.kind,
        tournament: tournament || '',
        matchDate: String(row.match_date || '').slice(0, 10),
        opponentSchool: row.opponent_school,
        opponentSchoolId: row.school_id,
        status: row.status,
        report: row.report,
        bout,
    };
};

/**
 * Local drafts carry a generated string id; server sheets have a numeric one.
 * That is the whole distinction the routes need.
 */
export const isServerId = (id) => /^\d+$/.test(String(id));

const scoresheetApi = {
    getScoresheets,
    getScoresheet,
    submitScoresheet,
    updateScoresheet,
    submitTournamentBout,
    updateTournamentSheet,
    commitScoresheet,
    deleteScoresheet,
    isServerId,
    dualSheetFromServer,
    tournamentSheetFromServer,
};

export default scoresheetApi;
