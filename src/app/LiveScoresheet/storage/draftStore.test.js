import { createDualEditDraft, createTournamentEditDraft, editDraftId, getDraft, openEditDraft } from './draftStore';
import { dualSheetFromServer } from '../services/scoresheetApi';

// The Dundalk girls dual, stored 30-30 before the tiebreaker fix, here reduced
// to one forfeit each way.
const serverRow = (ourScore, opponentScore) => ({
    scoresheet_id: 99,
    match_date: '2026-12-12T05:00:00.000Z',
    opponent_school: 'Dundalk (Girls)',
    school_id: 12,
    venue: 'Away',
    starting_weight: 100,
    status: 'Committed',
    team_match_id: 168,
    our_score: ourScore,
    opponent_score: opponentScore,
    official_our_score: null,
    official_opponent_score: null,
    report: 'stored',
    bouts: [
        { weight: 100, wrestler: 'A', opponent: 'FF', forfeit: 'theirs', status: 'Final', events: [] },
        { weight: 105, wrestler: '', opponent: '', forfeit: 'ours', status: 'Final', events: [] },
    ],
});

beforeEach(() => window.localStorage.clear());

test('an edit draft points back at its sheet and keeps the bare school name', () => {
    const draft = createDualEditDraft(dualSheetFromServer(serverRow(6, 6)));
    expect(draft.id).toBe(editDraftId(99));
    expect(draft.editOf).toBe(99);
    expect(draft.opponentSchool).toBe('Dundalk');
    expect(draft.division).toBe('girls');
    expect(draft.matchDate).toBe('2026-12-12');
    expect(draft.teamMatchId).toBe(168);
    expect(draft.tiebreakWinner).toBe(null);
    expect(draft.report).toBeUndefined();
});

test('a tiebreaker the dual was recorded with is carried over', () => {
    expect(createDualEditDraft(dualSheetFromServer(serverRow(6, 7))).tiebreakWinner).toBe('theirs');
    expect(createDualEditDraft(dualSheetFromServer(serverRow(7, 6))).tiebreakWinner).toBe('ours');
});

test('Edit on a sheet already being edited picks the edit back up', () => {
    const sheet = dualSheetFromServer(serverRow(6, 6));
    const first = openEditDraft(sheet, createDualEditDraft);
    const changed = { ...first, matchDate: '2026-12-11' };
    window.localStorage.setItem(
        'wrestlingdb.liveScoresheets.v1',
        JSON.stringify({ version: 1, sheets: { [first.id]: changed } }),
    );
    expect(openEditDraft(sheet, createDualEditDraft).matchDate).toBe('2026-12-11');
});

test('a tournament edit draft keeps its bout, match id and all', () => {
    const draft = createTournamentEditDraft({
        id: '120',
        kind: 'tournament',
        tournament: 'Knightmare',
        matchDate: '2026-12-05',
        status: 'Committed',
        report: 'x',
        bout: { weight: 144, matchId: 4410 },
    });
    expect([draft.id, draft.kind, draft.editOf, draft.bout.matchId]).toEqual(['edit_120', 'tournament', 120, 4410]);
});
