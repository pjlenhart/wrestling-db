import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import SubmitDialog from './SubmitDialog';

const draft = {
    opponentSchool: 'Dundalk',
    bouts: [
        { weight: 100, forfeit: 'theirs' },
        { weight: 105, forfeit: 'ours' },
    ],
};
const dual = (ourScore, opponentScore) => ({ ourScore, opponentScore, errors: [], warnings: [] });

const finish = () => screen.getByRole('button', { name: 'Finish dual' });

test('a dual tied on bouts asks who won the tiebreaker before it can be finished', () => {
    const onConfirm = jest.fn();
    render(<SubmitDialog open draft={draft} dual={dual(30, 30)} onClose={() => {}} onConfirm={onConfirm} />);

    expect(screen.getByText('The bouts are tied. Who won the tiebreaker?')).toBeInTheDocument();
    expect(finish()).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Dundalk' }));
    expect(screen.getByText('Final, with the tiebreaker')).toBeInTheDocument();
    expect(screen.getByText(/30\s*–\s*31/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Our score'), { target: { value: '30' } });
    fireEvent.change(screen.getByLabelText('Their score'), { target: { value: '31' } });
    expect(screen.queryByText(/The book says/)).not.toBeInTheDocument();

    fireEvent.click(finish());
    expect(onConfirm).toHaveBeenCalledWith({
        officialOurScore: 30,
        officialOpponentScore: 31,
        tiebreakWinner: 'theirs',
    });
});

test('a dual that is not tied has no tiebreaker', () => {
    const onConfirm = jest.fn();
    render(<SubmitDialog open draft={draft} dual={dual(42, 30)} onClose={() => {}} onConfirm={onConfirm} />);

    expect(screen.queryByText(/Who won the tiebreaker/)).not.toBeInTheDocument();
    fireEvent.click(finish());
    expect(onConfirm).toHaveBeenCalledWith({
        officialOurScore: null,
        officialOpponentScore: null,
        tiebreakWinner: null,
    });
});
