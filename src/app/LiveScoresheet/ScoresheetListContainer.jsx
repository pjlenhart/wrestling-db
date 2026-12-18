import React, { useEffect, useRef, useState } from 'react';
import {
    listDrafts,
    deleteDraft,
    isTournamentDraft,
    DraftStoreError,
    KIND_DUAL,
    KIND_TOURNAMENT,
    STATUS_IN_PROGRESS,
} from './storage/draftStore';
import { commitScoresheet, deleteScoresheet, getScoresheets } from './services/scoresheetApi';
import { deriveLiveDual } from './scoring/liveBout';
import { deriveTournamentBout } from './scoring/tournamentBout';
import ScoresheetList from './components/ScoresheetList';

/**
 * The two halves of the list.
 *
 * A dual being scored exists only on the device that is scoring it; a submitted
 * one exists only on the server. Neither source alone is the whole picture, so
 * both are fetched and normalised into one shape the list can render.
 */

/** A tournament draft's one bout, scored as far as it has got. */
const localTournamentRow = (draft) => {
    let derived = null;
    try {
        derived = deriveTournamentBout({ ...draft, bout: draft.bout || {} });
    } catch (err) {
        // Same rule as a dual: a draft that will not derive still gets a row.
    }
    const bout = draft.bout || {};

    return {
        key: `local-${draft.id}`,
        id: draft.id,
        kind: KIND_TOURNAMENT,
        source: 'local',
        matchDate: draft.matchDate,
        tournament: draft.tournament,
        opponentSchool: draft.opponentSchool,
        weight: bout.weight,
        wrestler: bout.wrestler,
        opponent: bout.opponent,
        status: STATUS_IN_PROGRESS,
        result: derived?.result ?? null,
        method: derived?.method ?? null,
        period: derived?.period ?? null,
        recorded: derived ? derived.record : true,
        pointsFor: derived?.pointsFor ?? null,
        pointsAgainst: derived?.pointsAgainst ?? null,
        // No team score: a tournament sheet is a single bout.
        ourScore: null,
        opponentScore: null,
        editOf: draft.editOf || null,
        draft,
    };
};

const localRow = (draft) => {
    if (isTournamentDraft(draft)) return localTournamentRow(draft);

    let ourScore = null;
    let opponentScore = null;
    let decidedCount = null;

    try {
        const dual = deriveLiveDual(draft);
        ourScore = dual.ourScore;
        opponentScore = dual.opponentScore;
        decidedCount = dual.decidedCount;
    } catch (err) {
        // A draft that will not derive still deserves a row -- it is the only
        // copy, and hiding it would be the one unrecoverable outcome.
    }

    return {
        key: `local-${draft.id}`,
        id: draft.id,
        kind: KIND_DUAL,
        source: 'local',
        matchDate: draft.matchDate,
        opponentSchool: draft.opponentSchool,
        division: draft.division,
        level: draft.level,
        venue: draft.venue,
        status: STATUS_IN_PROGRESS,
        ourScore,
        opponentScore,
        decidedCount,
        boutCount: (draft.bouts || []).length,
        editOf: draft.editOf || null,
        draft,
    };
};

const serverRow = (sheet) => ({
    key: `server-${sheet.scoresheet_id}`,
    id: sheet.scoresheet_id,
    // Older APIs did not say; everything they returned was a dual.
    kind: sheet.kind || KIND_DUAL,
    source: 'server',
    tournament: sheet.tournament,
    weight: sheet.weight,
    wrestler: sheet.wrestler,
    opponent: sheet.opponent,
    result: sheet.result ?? null,
    method: sheet.method ?? null,
    period: sheet.period ?? null,
    pointsFor: sheet.points_for ?? null,
    pointsAgainst: sheet.points_against ?? null,
    recorded: sheet.recorded,
    matchDate: String(sheet.match_date || '').slice(0, 10),
    opponentSchool: sheet.opponent_school,
    venue: sheet.venue,
    status: sheet.status,
    ourScore: sheet.our_score,
    opponentScore: sheet.opponent_score,
    decidedCount: null,
    boutCount: null,
    teamMatchId: sheet.team_match_id,
});

const ScoresheetListContainer = () => {
    const [rows, setRows] = useState([]);
    const [error, setError] = useState(null);
    const [notice, setNotice] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const load = async () => {
        setIsLoading(true);

        let local = [];
        try {
            local = listDrafts().map(localRow);
            setError(null);
        } catch (err) {
            setError(err instanceof DraftStoreError ? err.message : 'Saved scoresheets could not be loaded.');
        }

        let server = [];
        try {
            const response = await getScoresheets();
            server = (response?.data || []).map(serverRow);
            setNotice(null);
        } catch (err) {
            // Drafts on this device are still perfectly usable offline, so this
            // is a notice rather than an error.
            console.error('Error fetching scoresheets:', err);
            setNotice('Submitted scoresheets could not be loaded. Drafts on this device are still shown.');
        }

        const byDate = (a, b) => String(b.matchDate).localeCompare(String(a.matchDate));
        setRows([...local.sort(byDate), ...server.sort(byDate)]);
        setIsLoading(false);
    };

    useEffect(() => {
        load();
    }, []);

    const handleDelete = async (row) => {
        // A stored sheet that never reached the record -- a second copy of a
        // dual submitted twice, say -- can go. A recorded one cannot: deleting
        // the sheet would leave its bouts on the record with nothing behind them.
        if (row.source === 'server') {
            if (row.status !== 'Submitted') return;
            if (!window.confirm('Delete this scoresheet? It was never recorded, so no results are affected.')) return;
            try {
                await deleteScoresheet(row.id);
                await load();
            } catch (err) {
                setError(err?.response?.data?.error || 'That scoresheet could not be deleted.');
            }
            return;
        }
        try {
            deleteDraft(row.id);
            load();
        } catch (err) {
            setError(err instanceof DraftStoreError ? err.message : 'That scoresheet could not be deleted.');
        }
    };

    // A second tap while the first is still on its way would record the dual
    // twice, so one at a time.
    const committing = useRef(false);
    const handleCommit = async (row) => {
        if (committing.current) return;
        committing.current = true;
        try {
            await commitScoresheet(row.id);
            await load();
        } catch (err) {
            setError(err?.response?.data?.error || 'That scoresheet could not be recorded.');
        } finally {
            committing.current = false;
        }
    };

    return (
        <ScoresheetList
            rows={rows}
            error={error}
            notice={notice}
            isLoading={isLoading}
            onDelete={handleDelete}
            onCommit={handleCommit}
        />
    );
};

export default ScoresheetListContainer;
