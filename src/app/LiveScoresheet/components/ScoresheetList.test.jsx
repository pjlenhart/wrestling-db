import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ScoresheetList from './ScoresheetList';

jest.mock('../permissions', () => ({ canEditScoresheets: () => true }));

const dual = (overrides) => ({
    key: `server-${overrides.id}`,
    kind: 'dual',
    source: 'server',
    matchDate: '2026-12-08',
    opponentSchool: 'Carver',
    venue: 'Away',
    ourScore: 60,
    opponentScore: 24,
    division: 'Girls',
    level: 'Varsity',
    ...overrides,
});

const renderList = (rows, onCommit = jest.fn()) => {
    render(
        <MemoryRouter>
            <ScoresheetList rows={rows} error={null} notice={null} isLoading={false} onDelete={jest.fn()} onCommit={onCommit} />
        </MemoryRouter>,
    );
    return onCommit;
};

describe('scoresheet cards', () => {
    test('a dual is named with its division, and JV when it is', () => {
        renderList([
            dual({ id: 85, status: 'Submitted' }),
            dual({ id: 83, status: 'Committed', division: 'Boys', level: 'JV' }),
        ]);
        expect(screen.getByText('at Carver (Girls)')).toBeInTheDocument();
        expect(screen.getByText('at Carver (Boys JV)')).toBeInTheDocument();
    });

    test('only a dual that was stored but not recorded can be recorded again', () => {
        const onCommit = renderList([
            dual({ id: 85, status: 'Submitted' }),
            dual({ id: 83, status: 'Committed', division: 'Boys' }),
        ]);
        const buttons = screen.getAllByRole('button', { name: 'Try recording this dual again' });
        expect(buttons).toHaveLength(1);
        fireEvent.click(buttons[0]);
        expect(onCommit).toHaveBeenCalledWith(expect.objectContaining({ id: 85 }));
    });
});
