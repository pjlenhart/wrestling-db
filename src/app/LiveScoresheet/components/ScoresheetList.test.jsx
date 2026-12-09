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
    ...overrides,
});

const renderList = (rows, onCommit = jest.fn(), onDelete = jest.fn()) => {
    render(
        <MemoryRouter>
            <ScoresheetList rows={rows} error={null} notice={null} isLoading={false} onDelete={onDelete} onCommit={onCommit} />
        </MemoryRouter>,
    );
    return onCommit;
};

describe('scoresheet cards', () => {
    test('a stored dual shows the name it was recorded under', () => {
        renderList([
            dual({ id: 85, status: 'Committed', opponentSchool: 'Carver (Girls)' }),
            dual({ id: 83, status: 'Committed' }),
        ]);
        expect(screen.getByText('at Carver (Girls)')).toBeInTheDocument();
        expect(screen.getByText('at Carver')).toBeInTheDocument();
    });

    test('a draft is named with its tag before it is submitted', () => {
        renderList([dual({ id: 'd1', key: 'local-d1', source: 'local', status: 'In progress', level: 'jv', draft: {} })]);
        expect(screen.getByText('at Carver (JV)')).toBeInTheDocument();
    });

    test('an unrecorded stored sheet can be deleted; a recorded one cannot', () => {
        const onDelete = jest.fn();
        renderList([dual({ id: 86, status: 'Submitted' }), dual({ id: 83, status: 'Committed' })], jest.fn(), onDelete);
        const buttons = screen.getAllByRole('button', { name: 'Delete this unrecorded scoresheet' });
        expect(buttons).toHaveLength(1);
        fireEvent.click(buttons[0]);
        expect(onDelete).toHaveBeenCalledWith(expect.objectContaining({ id: 86 }));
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
