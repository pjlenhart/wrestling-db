import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import TournamentSetup from './TournamentSetup';
import { createTournamentDraft, nextTournamentBout } from '../storage/draftStore';
import { MODE_QUICK } from '../scoring/tournamentBout';

const roster = [{ wrestler_id: 41, wrestler_name: 'Braylon L' }];

const recorded = {
    tournament: 'Tiger Takedown',
    matchDate: '2026-12-05',
    opponentSchool: 'Dulaney',
    opponentSchoolId: 9,
    bout: { weight: 120, wrestlerId: 41, wrestler: 'Braylon L', opponent: 'F. Kakos', mode: MODE_QUICK, matchId: 812 },
};

const renderSetup = (props) =>
    render(
        <MemoryRouter>
            <TournamentSetup tournaments={[]} roster={roster} schools={[]} error={null} {...props} />
        </MemoryRouter>,
    );

describe('a wrestler’s next tournament bout', () => {
    test('carries everything but the opponent', () => {
        expect(nextTournamentBout(recorded)).toEqual({
            tournament: 'Tiger Takedown',
            matchDate: '2026-12-05',
            weight: 120,
            division: 'boys',
            wrestlerId: 41,
            wrestler: 'Braylon L',
            mode: MODE_QUICK,
        });
    });

    test('starts the new draft in the same entry mode', () => {
        const draft = createTournamentDraft({ ...nextTournamentBout(recorded), opponent: 'J. Smith' });
        expect(draft.bout).toMatchObject({ weight: 120, wrestlerId: 41, opponent: 'J. Smith', mode: MODE_QUICK });
        expect(draft.bout.matchId).toBeNull();
    });

    test('the setup form comes up filled in and creates the bout', () => {
        const onCreate = jest.fn();
        renderSetup({ initial: nextTournamentBout(recorded), onCreate });

        expect(screen.getByText("Braylon L's next bout")).toBeInTheDocument();
        expect(screen.getByLabelText('Tournament')).toHaveValue('Tiger Takedown');
        expect(screen.getByLabelText('Our wrestler')).toHaveValue('Braylon L');

        fireEvent.change(screen.getByLabelText('Opponent'), { target: { value: 'J. Smith' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start bout' }));

        expect(onCreate).toHaveBeenCalledWith(
            expect.objectContaining({
                tournament: 'Tiger Takedown',
                matchDate: '2026-12-05',
                weight: 120,
                division: 'boys',
                wrestlerId: 41,
                wrestler: 'Braylon L',
                opponent: 'J. Smith',
                opponentSchool: '',
                mode: MODE_QUICK,
            }),
        );
    });

    test('the weight list has the boys first, then the girls, and shows only the number once picked', () => {
        const onCreate = jest.fn();
        renderSetup({ onCreate });

        fireEvent.mouseDown(screen.getByLabelText('Weight'));
        const listbox = within(screen.getByRole('listbox'));
        const entries = listbox.getAllByRole('option');
        expect(entries.map((o) => o.textContent)).toEqual([
            'Boys',
            ...['106', '113', '120', '126', '132', '138', '144', '150', '157', '165', '175', '190', '215', '285'],
            'Girls',
            ...['100', '105', '110', '115', '120', '125', '130', '135', '140', '145', '155', '170', '190', '235'],
        ]);
        expect(entries.filter((o) => o.classList.contains('ls-weight-group')).map((o) => o.textContent)).toEqual([
            'Boys',
            'Girls',
        ]);

        const shown = () => document.querySelector('.MuiSelect-select').textContent;

        // A header is a label, not a choice: nothing is picked and the list stays open.
        fireEvent.click(entries[0]);
        expect(shown()).not.toMatch(/\d/);
        expect(screen.getByRole('listbox')).toBeInTheDocument();

        // The girls' 120 (Girls header, then 100, 105, 110, 115, 120), not the boys'.
        fireEvent.click(entries[20]);
        expect(shown()).toBe('120');

        fireEvent.change(screen.getByLabelText('Tournament'), { target: { value: 'Girls Invitational' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start bout' }));
        expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ weight: 120, division: 'girls' }));
    });

    test('a fresh bout still starts blank', () => {
        renderSetup({ onCreate: jest.fn() });
        expect(screen.getByText('New tournament bout')).toBeInTheDocument();
        expect(screen.getByLabelText('Tournament')).toHaveValue('');
        expect(screen.getByLabelText('Our wrestler')).toHaveValue('');
    });
});
