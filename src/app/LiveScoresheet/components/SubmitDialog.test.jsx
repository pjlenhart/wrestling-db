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

test('deductions are listed, and a tie after them asks for the tiebreaker', () => {
    const onConfirm = jest.fn();
    const deducted = {
        ...dual(30, 30),
        boutsOurScore: 31,
        boutsOpponentScore: 30,
        deductions: [{ id: 'd1', weight: 150, side: 'ours', points: 1, reason: 'unsportsmanlike, coach' }],
    };
    render(<SubmitDialog open draft={draft} dual={deducted} onClose={() => {}} onConfirm={onConfirm} />);

    expect(screen.getByText(/31\s*–\s*30/)).toBeInTheDocument();
    expect(screen.getByText(/Towson −1 at 150 \(unsportsmanlike, coach\)/)).toBeInTheDocument();
    expect(screen.getByText('The score is tied after deductions. Who won the tiebreaker?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Towson' }));
    expect(screen.getByText('Final, after deductions and with the tiebreaker')).toBeInTheDocument();
    // 31-30 on bouts, 30-30 after ours, 31-30 with the tiebreaker.
    expect(screen.getAllByText(/31\s*–\s*30/, { selector: '.ls-submit-score-value' })).toHaveLength(2);
    fireEvent.click(finish());
    expect(onConfirm).toHaveBeenCalledWith({ officialOurScore: null, officialOpponentScore: null, tiebreakWinner: 'ours' });
});

test('a deduction with no tie shows the final score after it', () => {
    const deducted = {
        ...dual(29, 30),
        boutsOurScore: 30,
        boutsOpponentScore: 30,
        deductions: [{ id: 'd1', weight: 150, side: 'ours', points: 1 }],
    };
    render(<SubmitDialog open draft={draft} dual={deducted} onClose={() => {}} onConfirm={() => {}} />);

    expect(screen.queryByText(/Who won the tiebreaker/)).not.toBeInTheDocument();
    expect(screen.getByText('Final, after deductions')).toBeInTheDocument();
    expect(screen.getByText(/29\s*–\s*30/)).toBeInTheDocument();
    expect(finish()).toBeEnabled();
});

test('saving an edit starts from what was saved', () => {
    const onConfirm = jest.fn();
    const saved = { ...draft, officialOurScore: 30, officialOpponentScore: 31, tiebreakWinner: 'theirs' };
    render(<SubmitDialog open editing draft={saved} dual={dual(30, 30)} onClose={() => {}} onConfirm={onConfirm} />);

    expect(screen.getByText('Save changes to this dual')).toBeInTheDocument();
    expect(screen.getByLabelText('Our score')).toHaveValue(30);
    expect(screen.getByText('Final, with the tiebreaker')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onConfirm).toHaveBeenCalledWith({ officialOurScore: 30, officialOpponentScore: 31, tiebreakWinner: 'theirs' });
});
