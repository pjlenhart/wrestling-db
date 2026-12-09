import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import DualSetup from './DualSetup';

const renderSetup = (onCreate = jest.fn()) => {
    render(
        <MemoryRouter>
            <DualSetup schools={[]} isLoading={false} error={null} onCreate={onCreate} />
        </MemoryRouter>,
    );
    return onCreate;
};

const weightsListed = () => {
    fireEvent.mouseDown(screen.getByLabelText('Starting weight (drawn)'));
    const names = within(screen.getByRole('listbox'))
        .getAllByRole('option')
        .map((o) => o.textContent);
    fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' });
    return names;
};

describe('setting up a dual', () => {
    test('a boys dual by default, with the boys weights', () => {
        renderSetup();
        expect(screen.getByLabelText('Boys')).toBeChecked();
        expect(weightsListed()).toEqual(['No draw — start at 106', '106', '113', '120', '126', '132', '138', '144', '150', '157', '165', '175', '190', '215', '285']);
    });

    test('picking Girls lists the girls weights and lays the sheet out with them', () => {
        const onCreate = renderSetup();
        fireEvent.click(screen.getByLabelText('Girls'));
        expect(screen.getByLabelText('Girls')).toBeChecked();
        expect(weightsListed()).toEqual(['No draw — start at 100', '100', '105', '110', '115', '120', '125', '130', '135', '140', '145', '155', '170', '190', '235']);
        expect(screen.getByText(/Bouts will be laid out 100/)).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText('Opponent school'), { target: { value: 'Dulaney' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start scoring' }));
        expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ division: 'girls', startingWeight: null }));
    });

    test('switching ladders clears a drawn weight from the other one', () => {
        renderSetup();
        fireEvent.mouseDown(screen.getByLabelText('Starting weight (drawn)'));
        fireEvent.click(within(screen.getByRole('listbox')).getByText('157'));
        expect(screen.getByText(/Bouts will be laid out 157/)).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Girls'));
        expect(screen.getByText(/Bouts will be laid out 100/)).toBeInTheDocument();
    });

    test('varsity by default', () => {
        const onCreate = renderSetup();
        expect(screen.getByLabelText('Varsity')).toBeChecked();
        fireEvent.change(screen.getByLabelText('Opponent school'), { target: { value: 'Carver' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start scoring' }));
        expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ division: 'boys', level: 'varsity' }));
    });

    test('a JV dual says so', () => {
        const onCreate = renderSetup();
        fireEvent.click(screen.getByLabelText('JV'));
        fireEvent.change(screen.getByLabelText('Opponent school'), { target: { value: 'Carver' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start scoring' }));
        expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ division: 'boys', level: 'jv' }));
    });

    test('there is no girls JV', () => {
        const onCreate = renderSetup();
        fireEvent.click(screen.getByLabelText('JV'));
        fireEvent.click(screen.getByLabelText('Girls'));
        expect(screen.queryByLabelText('JV')).not.toBeInTheDocument();
        fireEvent.change(screen.getByLabelText('Opponent school'), { target: { value: 'Carver' } });
        fireEvent.click(screen.getByRole('button', { name: 'Start scoring' }));
        expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ division: 'girls', level: 'varsity' }));
    });
});
