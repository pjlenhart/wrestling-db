/**
 * Local persistence for live scoresheets.
 *
 * Until the API lands this is the only copy of a dual, so every write is
 * checked and every failure is reported rather than swallowed. A scorer who
 * silently loses a card at 190 has no way to reconstruct it.
 */

import {
    DIVISION_BOYS,
    LEVEL_VARSITY,
    boutOrder,
    createBout,
    deriveLiveDual,
    divisionOf,
    levelOf,
} from '../scoring/liveBout';
import { untagged } from '../../common/dualName';
import { MODE_LIVE, MODE_QUICK, createTournamentBout } from '../scoring/tournamentBout';

const STORAGE_KEY = 'wrestlingdb.liveScoresheets.v1';
const SCHEMA_VERSION = 1;

export const STATUS_IN_PROGRESS = 'In Progress';
export const STATUS_SUBMITTED = 'Submitted';

/** Drafts saved before tournament sheets existed carry no kind: they are duals. */
export const KIND_DUAL = 'dual';
export const KIND_TOURNAMENT = 'tournament';

export const isTournamentDraft = (draft) => Boolean(draft) && draft.kind === KIND_TOURNAMENT;

export class DraftStoreError extends Error {}

function readAll() {
    let raw;
    try {
        raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
        throw new DraftStoreError(
            'This browser is blocking local storage, so scoresheets cannot be saved. ' +
                'Private browsing usually causes this.',
        );
    }

    if (!raw) return {};

    try {
        const parsed = JSON.parse(raw);
        return parsed && parsed.sheets ? parsed.sheets : {};
    } catch (err) {
        // Better to refuse than to quietly hand back an empty list and let the
        // next save overwrite whatever is actually in there.
        throw new DraftStoreError('The saved scoresheets on this device could not be read.');
    }
}

function writeAll(sheets) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: SCHEMA_VERSION, sheets }));
    } catch (err) {
        if (err && (err.name === 'QuotaExceededError' || err.code === 22)) {
            throw new DraftStoreError(
                'This device is out of local storage space. Submit or delete an old ' +
                    'scoresheet to free some up.',
            );
        }
        throw new DraftStoreError('The scoresheet could not be saved to this device.');
    }
}

function draftId() {
    return `ls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Newest first, so the sheet most likely to be resumed is at the top. */
export function listDrafts() {
    return Object.values(readAll()).sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
}

export function getDraft(id) {
    return readAll()[id] || null;
}

export function saveDraft(draft) {
    const sheets = readAll();
    const saved = { ...draft, updatedAt: new Date().toISOString() };
    sheets[draft.id] = saved;
    writeAll(sheets);
    return saved;
}

export function deleteDraft(id) {
    const sheets = readAll();
    delete sheets[id];
    writeAll(sheets);
}

/**
 * Start a dual with a full fourteen-bout card.
 *
 * Every weight is laid out up front, in the order they will be wrestled, so a
 * scorer never has to add a row mid-dual -- they only fill one in.
 */
export function createDraft({
    matchDate,
    opponentSchool,
    opponentSchoolId = null,
    venue = 'Home',
    startingWeight = null,
    division = DIVISION_BOYS,
    level = LEVEL_VARSITY,
}) {
    const now = new Date().toISOString();
    const order = boutOrder(startingWeight, division);

    return {
        id: draftId(),
        kind: KIND_DUAL,
        version: SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
        matchDate,
        opponentSchool,
        opponentSchoolId,
        venue,
        /** 'boys' or 'girls': whose fourteen weights the card is laid out with. */
        division: divisionOf(division),
        /** 'varsity' or 'jv'. */
        level: levelOf(level),
        startingWeight: startingWeight ? Number(startingWeight) : null,
        status: STATUS_IN_PROGRESS,
        bouts: order.map(createBout),
        /** Filled in at submit, from the official scorer's book. */
        officialOurScore: null,
        officialOpponentScore: null,
    };
}

/**
 * Start a tournament sheet: one bout.
 *
 * Only the tournament, date and weight have to be known up front. Everything
 * else -- even who the opponent is -- can be filled in at the mat, which is
 * often the first time anybody knows it.
 */
export function createTournamentDraft({
    tournament,
    matchDate,
    weight,
    division = null,
    wrestlerId = null,
    wrestler = '',
    opponent = '',
    opponentSchool = '',
    opponentSchoolId = null,
    mode = MODE_LIVE,
}) {
    const now = new Date().toISOString();
    const bout = createTournamentBout(Number(weight));

    return {
        id: draftId(),
        kind: KIND_TOURNAMENT,
        version: SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
        tournament,
        matchDate,
        opponentSchool,
        opponentSchoolId,
        status: STATUS_IN_PROGRESS,
        bout: {
            ...bout,
            division: divisionOf(division, weight),
            wrestlerId,
            wrestler,
            opponent,
            mode: mode === MODE_QUICK ? MODE_QUICK : MODE_LIVE,
        },
    };
}

/**
 * What a wrestler's next bout at the same tournament starts with.
 *
 * A wrestler goes through a tournament at one weight, so their bouts are
 * entered one after another: the tournament, date, weight, wrestler and the
 * way the last bout was entered carry over, and only the opponent is new.
 * The date is kept as a starting point; a two-day event changes it on day two.
 */
export function nextTournamentBout(sheet) {
    const bout = sheet.bout || {};
    return {
        tournament: sheet.tournament || '',
        matchDate: sheet.matchDate || '',
        weight: bout.weight ?? '',
        division: divisionOf(bout.division, bout.weight),
        wrestlerId: bout.wrestlerId ?? null,
        wrestler: bout.wrestler || '',
        mode: bout.mode === MODE_QUICK ? MODE_QUICK : MODE_LIVE,
    };
}

/**
 * Correcting a stored sheet.
 *
 * An edit is a draft like any other -- scored on this device, saved on every
 * change, survives a closed tab -- that remembers which stored sheet it came
 * from (`editOf`), so saving it rewrites that sheet instead of adding a new
 * one. Each stored sheet has one edit draft at most, so Edit on a sheet
 * already being edited picks the edit back up.
 */
export const editDraftId = (scoresheetId) => `edit_${scoresheetId}`;

export const isEditDraft = (draft) => Boolean(draft && draft.editOf);

/**
 * An edit of a stored dual, from `dualSheetFromServer`.
 *
 * The opponent goes back to the bare school name -- the server tags it again
 * from the division and level -- and a tiebreaker the dual was recorded with
 * is carried over: it shows as a stored score one point off the tie.
 */
export function createDualEditDraft(sheet) {
    const now = new Date().toISOString();
    let tiebreakWinner = null;
    try {
        const dual = deriveLiveDual(sheet);
        const stored = [sheet.storedOurScore, sheet.storedOpponentScore];
        if (dual.ourScore === dual.opponentScore && stored[0] !== null && stored[0] !== stored[1]) {
            tiebreakWinner = stored[0] > stored[1] ? 'ours' : 'theirs';
        }
    } catch (err) {
        // A sheet that will not derive can still be edited; that is the point.
    }

    const { report, storedOurScore, storedOpponentScore, ...rest } = sheet;
    return {
        ...rest,
        id: editDraftId(sheet.id),
        kind: KIND_DUAL,
        version: SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
        opponentSchool: untagged(sheet.opponentSchool),
        status: STATUS_IN_PROGRESS,
        editOf: Number(sheet.id),
        editStatus: sheet.status,
        tiebreakWinner,
    };
}

/** An edit of a stored tournament bout, from `tournamentSheetFromServer`. */
export function createTournamentEditDraft(sheet) {
    const now = new Date().toISOString();
    const { report, ...rest } = sheet;
    return {
        ...rest,
        id: editDraftId(sheet.id),
        kind: KIND_TOURNAMENT,
        version: SCHEMA_VERSION,
        createdAt: now,
        updatedAt: now,
        status: STATUS_IN_PROGRESS,
        editOf: Number(sheet.id),
        editStatus: sheet.status,
    };
}

/** The edit draft for a stored sheet: the one already started, or a new one. */
export function openEditDraft(sheet, create) {
    const existing = getDraft(editDraftId(sheet.id));
    return existing || saveDraft(create(sheet));
}

/**
 * A JSON copy of one sheet.
 *
 * An escape hatch worth having while this is the only copy: a scorer can hand
 * off a dual, or keep it, without waiting for the API.
 */
export function exportDraft(draft) {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const name = isTournamentDraft(draft)
        ? `${draft.tournament || 'tournament'}-${draft.bout?.weight || ''}`
        : draft.opponentSchool || 'dual';
    link.download = `scoresheet-${name}-${draft.matchDate}.json`.replace(/\s+/g, '-');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
