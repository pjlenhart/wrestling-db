import React from 'react';
import { render, screen } from '@testing-library/react';
import BoutGrid from './BoutGrid';
import { deriveTournamentBout, gridResult, gridResultsOf } from '../scoring/tournamentBout';

const liveBout = {
    weight: 120,
    wrestlerId: 41,
    wrestler: 'Braylon L',
    opponent: 'F. Kakos',
    events: [
        { id: 'a', side: 'ours', period: '1', token: 'T3' },
        { id: 'b', side: 'theirs', period: '2', token: 'E1' },
        { id: 'c', side: 'ours', period: '2', token: 'T3' },
    ],
    status: 'Final',
    forfeit: null,
    winner: null,
    method: null,
    mode: 'live',
    fallTime: '',
};

const sheetOf = (bout) => ({ tournament: 'Tiger Takedown', matchDate: '2026-12-05', opponentSchool: 'Dulaney', bout });

describe('the scorebook grid for one tournament bout', () => {
    test('shows each mark in the period it was scored, and the bout’s own score', () => {
        const derived = deriveTournamentBout(sheetOf(liveBout));
        render(
            <BoutGrid
                bouts={[liveBout]}
                activeWeight={null}
                resultsByWeight={gridResultsOf(liveBout, derived)}
                describeResult={gridResult}
            />,
        );

        expect(screen.getByText('Braylon L')).toBeInTheDocument();
        expect(screen.getByText('F. Kakos')).toBeInTheDocument();
        // One takedown in the 1st and one in the 2nd, each in its own column.
        expect(screen.getAllByText('T3')).toHaveLength(2);
        expect(screen.getByText('E1')).toBeInTheDocument();
        expect(screen.getByText('W 6–1')).toBeInTheDocument();
        expect(screen.getByText('Minor Decision')).toBeInTheDocument();
        // No team points on a single bout.
        expect(screen.queryByText(/^\+\d/)).not.toBeInTheDocument();
    });

    test('a bout still being wrestled shows its status, not a result', () => {
        const open = { ...liveBout, status: 'In Progress' };
        const derived = deriveTournamentBout(sheetOf(open));
        render(<BoutGrid bouts={[open]} activeWeight={null} resultsByWeight={gridResultsOf(open, derived)} describeResult={gridResult} />);
        expect(screen.getByText('In Progress')).toBeInTheDocument();
        expect(screen.queryByText('W 6–1')).not.toBeInTheDocument();
    });

    test('a dual still shows team points when no describer is given', () => {
        render(
            <BoutGrid
                bouts={[liveBout]}
                activeWeight={120}
                resultsByWeight={{ 120: { result: 'Win', teamPointsFor: 3, teamPointsAgainst: 0, method: 'Decision' } }}
                onSelectBout={() => {}}
            />,
        );
        expect(screen.getByText('+3')).toBeInTheDocument();
    });
});
