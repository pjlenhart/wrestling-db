import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useHistory } from 'react-router-dom';
import { getWrestlers } from '../services/rosterService';
import { getSchools } from '../services/schoolService';
import {
    getDraft,
    saveDraft,
    deleteDraft,
    isTournamentDraft,
    createTournamentEditDraft,
    editDraftId,
    openEditDraft,
    DraftStoreError,
} from './storage/draftStore';
import { readCachedRoster, writeCachedRoster } from './storage/rosterCache';
import {
    ALREADY_RECORDED,
    commitScoresheet,
    getScoresheet,
    submitTournamentBout,
    updateTournamentSheet,
    isServerId,
    tournamentSheetFromServer,
} from './services/scoresheetApi';
import {
    addEvent,
    undoLastEvent,
    removeEvent,
    BOUT_FINAL,
    BOUT_IN_PROGRESS,
    BOUT_SCHEDULED,
} from './scoring/liveBout';
import { canEditScoresheets } from './permissions';
import TournamentWorkspace from './components/TournamentWorkspace';

/** A draft lookup that never throws: only used to label a button. */
const safeGetDraft = (draftId) => {
    try {
        return getDraft(draftId);
    } catch (err) {
        return null;
    }
};

const TournamentWorkspaceContainer = () => {
    const { id } = useParams();
    const history = useHistory();

    const [draft, setDraft] = useState(null);
    const [roster, setRoster] = useState(readCachedRoster);
    const [schools, setSchools] = useState([]);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    // Set when the server held a bout back as already on record.
    const [rematch, setRematch] = useState(null);

    // A numeric id is a submitted sheet on the server; anything else is a draft
    // on this device. Only the latter can be scored.
    const fromServer = isServerId(id);
    const readOnly = fromServer || !canEditScoresheets();

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            if (fromServer) {
                try {
                    const { data } = await getScoresheet(id);
                    if (cancelled) return;
                    // A dual's link can land here; send it where it belongs.
                    if (data.kind !== 'tournament') {
                        history.replace(`/scoresheet/${id}`);
                        return;
                    }
                    setDraft(tournamentSheetFromServer(data));
                } catch (err) {
                    if (cancelled) return;
                    if (err?.response?.status === 404) setNotFound(true);
                    else setError('That scoresheet could not be loaded.');
                }
                return;
            }

            try {
                const found = getDraft(id);
                if (!found) {
                    setNotFound(true);
                    return;
                }
                if (!isTournamentDraft(found)) {
                    history.replace(`/scoresheet/${id}`);
                    return;
                }
                setDraft(found);
            } catch (err) {
                setError(err instanceof DraftStoreError ? err.message : 'That scoresheet could not be opened.');
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [id, fromServer, history]);

    useEffect(() => {
        const loadRoster = async () => {
            try {
                const response = await getWrestlers();
                const fetched = response?.data || [];
                if (fetched.length) {
                    setRoster(fetched);
                    writeCachedRoster(fetched);
                }
            } catch (err) {
                // The cached roster is already loaded, so this is not fatal.
                console.error('Error fetching roster:', err);
            }
        };
        const loadSchools = async () => {
            try {
                const response = await getSchools();
                setSchools(response?.data || []);
            } catch (err) {
                // The school can always be typed, so the directory is optional.
                console.error('Error fetching schools:', err);
            }
        };
        loadRoster();
        loadSchools();
    }, []);

    /**
     * Persist on every change.
     *
     * A draft is the only copy of a bout in progress, so nothing is batched or
     * deferred -- a change that has been made is a change that has been written.
     */
    const updateDraft = useCallback((updater) => {
        setDraft((current) => {
            if (!current) return current;
            const next = updater(current);
            try {
                saveDraft(next);
                setError(null);
            } catch (err) {
                setError(
                    err instanceof DraftStoreError ? err.message : 'That change could not be saved to this device.',
                );
            }
            return next;
        });
    }, []);

    const updateBout = useCallback(
        (updater) => updateDraft((current) => ({ ...current, bout: updater(current.bout) })),
        [updateDraft],
    );

    /** Only once the server has it is the local copy safe to remove. */
    const finishRecorded = (scoresheetId) => {
        try {
            deleteDraft(draft.id);
        } catch (err) {
            console.error('Draft could not be cleared:', err);
        }
        history.push(`/scoresheet/tournament/${scoresheetId}`);
    };

    /** Start correcting this stored bout, or pick up an edit already started on this device. */
    const handleEdit = () => {
        try {
            const editDraft = openEditDraft(draft, createTournamentEditDraft);
            history.push(`/scoresheet/tournament/${editDraft.id}`);
        } catch (err) {
            setError(err instanceof DraftStoreError ? err.message : 'That scoresheet could not be opened for editing.');
        }
    };

    const handleDiscardEdit = () => {
        if (!window.confirm('Throw away these changes? The saved scoresheet stays as it is.')) return;
        try {
            deleteDraft(draft.id);
        } catch (err) {
            console.error('Draft could not be cleared:', err);
        }
        history.push(`/scoresheet/tournament/${draft.editOf}`);
    };

    /**
     * Save a correction over the stored sheet.
     *
     * The same rematch question as a new bout: the server refuses a bout that
     * matches another on record, and a yes sends it again marked as a rematch.
     */
    const saveEdit = async (sheet) => {
        setSubmitting(true);
        setError(null);
        try {
            await updateTournamentSheet(sheet.editOf, sheet);
            finishRecorded(sheet.editOf);
        } catch (err) {
            const status = err?.response?.status;
            const body = err?.response?.data;
            if (status === 409 && body?.code === ALREADY_RECORDED) {
                setRematch({ edit: true, matchIds: body.details?.matchIds || [] });
                setSubmitting(false);
                return;
            }
            const problems = body?.problems ? ` (${body.problems.join('; ')})` : '';
            const why = body?.error ? `${body.error}${problems}` : 'The changes could not be saved.';
            setError(
                status === 401 || status === 403
                    ? 'Your session expired or cannot edit scoresheets. Sign in again and press Save — your changes are still on this device.'
                    : body?.saved
                    ? `Your changes were saved to scoresheet #${sheet.editOf}, but it could not be recorded: ${why} Fix it here and save again.`
                    : `${why} Nothing was changed, and your changes are still on this device.`,
            );
            setSubmitting(false);
        }
    };

    const handleSubmit = async () => {
        if (draft.editOf) {
            await saveEdit(draft);
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const { data } = await submitTournamentBout(draft);
            finishRecorded(data.scoresheetId);
        } catch (err) {
            const status = err?.response?.status;
            const body = err?.response?.data;

            // The same wrestler, opponent and day are already on record. That
            // is either this bout entered twice or a rematch for a place, and
            // only the scorer knows which -- so ask rather than refuse. The
            // sheet is already stored, so a yes only has to commit it.
            if (status === 409 && body?.code === ALREADY_RECORDED && body?.scoresheetId) {
                setRematch({ scoresheetId: body.scoresheetId, matchIds: body.details?.matchIds || [] });
                setSubmitting(false);
                return;
            }

            if (status === 401 || status === 403) {
                setError(
                    status === 403
                        ? 'That account is not allowed to submit scoresheets. Nothing was recorded, and this bout is still saved on this device.'
                        : 'Your session expired. Sign in again and press Record — this bout is still saved on this device.',
                );
                setSubmitting(false);
                return;
            }

            const problems = body?.problems ? ` (${body.problems.join('; ')})` : '';
            setError(
                body?.error
                    ? `${body.error}${problems} Nothing was recorded, and this bout is still saved on this device.`
                    : 'The bout could not be submitted. It is still saved on this device.',
            );
            setSubmitting(false);
        }
    };

    const handleConfirmRematch = async () => {
        if (rematch.edit) {
            setRematch(null);
            const next = { ...draft, bout: { ...draft.bout, rematch: true } };
            updateDraft(() => next);
            await saveEdit(next);
            return;
        }

        const { scoresheetId } = rematch;
        setRematch(null);
        setSubmitting(true);
        setError(null);
        try {
            await commitScoresheet(scoresheetId, { rematch: true });
            finishRecorded(scoresheetId);
        } catch (err) {
            const body = err?.response?.data;
            setError(
                `${body?.error || 'The rematch could not be recorded.'} This bout is still saved on this device.`,
            );
            setSubmitting(false);
        }
    };

    const handleDeclineRematch = () => {
        setRematch(null);
        if (draft.editOf) {
            setError(
                'Not saved: that bout is already on the record. Your changes are still on this device; check the bout against the one on record.',
            );
            return;
        }
        setError(
            'Not recorded: that bout is already on the record. This copy is still saved on this device, so check it against the one on record and delete whichever is wrong.',
        );
    };

    // The pad's handlers carry a weight, because a dual has fourteen bouts.
    // A tournament sheet has one, so the weight is ignored.
    const handlers = {
        onScore: (_weight, { side, period, token }) => updateBout((bout) => addEvent(bout, { side, period, token })),

        onUndo: () => updateBout(undoLastEvent),

        onRemoveEvent: (_weight, eventId) => updateBout((bout) => removeEvent(bout, eventId)),

        /** Accepts a roster option or a plain typed name, as a dual does. */
        onSetWrestler: (_weight, wrestler) =>
            updateBout((bout) => {
                const fromRoster = wrestler && typeof wrestler === 'object';
                return {
                    ...bout,
                    wrestlerId: fromRoster ? wrestler.wrestler_id : null,
                    wrestler: fromRoster ? wrestler.wrestler_name : wrestler || '',
                };
            }),

        onSetOpponent: (_weight, name) => updateBout((bout) => ({ ...bout, opponent: name })),

        /**
         * Unlike a dual, the names are left alone.
         *
         * A dual writes 'FF' over the side that did not wrestle. A tournament
         * forfeit is still a bout against a named opponent -- it is what goes
         * on our wrestler's record, and what stops it being entered twice.
         */
        onSetForfeit: (_weight, side) =>
            updateBout((bout) => {
                if (side) return { ...bout, forfeit: side, status: BOUT_FINAL };
                return { ...bout, forfeit: null, status: bout.events.length ? BOUT_IN_PROGRESS : BOUT_SCHEDULED };
            }),

        onSetWinner: (_weight, winner) => updateBout((bout) => ({ ...bout, winner })),

        onSetMethod: (_weight, method) => updateBout((bout) => ({ ...bout, method })),

        onSetStatus: (_weight, status) => updateBout((bout) => ({ ...bout, status })),

        onSetWeight: (weight, division) => updateBout((bout) => ({ ...bout, weight, division })),

        onSetSchool: ({ name, id: schoolId }) =>
            updateDraft((current) => ({ ...current, opponentSchool: name, opponentSchoolId: schoolId })),

        onSetMode: (mode) => updateBout((bout) => ({ ...bout, mode })),

        onSetQuick: (quick) => updateBout((bout) => ({ ...bout, quick })),

        onSetFallTime: (fallTime) => updateBout((bout) => ({ ...bout, fallTime })),

        onSubmit: handleSubmit,

        onSetDetails: ({ tournament, matchDate }) => updateDraft((current) => ({ ...current, tournament, matchDate })),
    };

    return (
        <TournamentWorkspace
            draft={draft}
            roster={roster}
            schools={schools}
            notFound={notFound}
            error={error}
            readOnly={readOnly}
            fromServer={fromServer}
            submitting={submitting}
            rematch={rematch}
            onConfirmRematch={handleConfirmRematch}
            onDeclineRematch={handleDeclineRematch}
            onEdit={fromServer ? handleEdit : undefined}
            editStarted={fromServer && Boolean(safeGetDraft(editDraftId(id)))}
            onDiscardEdit={draft?.editOf ? handleDiscardEdit : undefined}
            {...handlers}
        />
    );
};

export default TournamentWorkspaceContainer;
