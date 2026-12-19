import React from 'react';
import { Card, Points, Table } from './parts';

/** Leaders beyond this many are folded into "and N more". */
const MAX_SHOWN = 3;

/** Wrestlers in a Leader or Close cell, each with their number under the name. */
const People = ({ list }) => {
    if (!list.length) return <span className="ins-cell-sub">–</span>;
    const shown = list.slice(0, MAX_SHOWN);
    return (
        <span className="ins-leader-people">
            {shown.map((p) => (
                <span className="ins-leader-person" key={p.id ?? p.name}>
                    {p.id != null ? (
                        <a className="ins-link" href={`/wrestlers/${p.id}`}>
                            {p.name}
                        </a>
                    ) : (
                        p.name
                    )}
                    <span className="ins-cell-sub">{p.value}</span>
                </span>
            ))}
            {list.length > shown.length && (
                <span className="ins-cell-sub">and {list.length - shown.length} more</span>
            )}
        </span>
    );
};

const COLUMNS = [
    {
        key: 'measure',
        label: 'Measure',
        align: 'left',
        render: (m) => (
            <span className="ins-leader-measure">
                {m.measure}
                {m.note && <span className="ins-cell-sub">{m.note}</span>}
            </span>
        ),
    },
    { key: 'leader', label: 'Leader', align: 'left', render: (m) => <People list={m.leaders} /> },
    { key: 'close', label: 'Close', align: 'left', render: (m) => <People list={m.close} /> },
];

/**
 * Kings (or Queens) of Defense and of Offense: for each measure, who leads
 * and who's close behind, plus story lines about the takedowns given up.
 */
const LeaderBoards = ({ t }) => {
    const { leaders, team } = t;
    const who = `Wrestlers with ${leaders.min} or more wrestled bouts.`;
    return (
        <div className="ins-grid-2">
            <Card
                title={`${team.leaders} of Defense`}
                subtitle={`${who} Periods on the mat count the period a bout ended in when it ended early. Escapes aren't held against anyone, since some are cut on purpose.`}
            >
                <Table
                    className="ins-leaders"
                    caption={`${team.label}: ${team.leaders} of Defense`}
                    rowKey={(m) => m.id}
                    columns={COLUMNS}
                    rows={leaders.defense}
                    empty="No one qualifies yet."
                />
                {leaders.stories.length > 0 && (
                    <div className="ins-leader-stories">
                        <h3 className="ins-subhead">Takedowns given up</h3>
                        <Points>
                            {leaders.stories.map((s) => (
                                <li className="ins-point" key={s.id}>
                                    {s.text}
                                </li>
                            ))}
                        </Points>
                    </div>
                )}
            </Card>
            <Card title={`${team.leaders} of Offense`} subtitle={who}>
                <Table
                    className="ins-leaders"
                    caption={`${team.label}: ${team.leaders} of Offense`}
                    rowKey={(m) => m.id}
                    columns={COLUMNS}
                    rows={leaders.offense}
                    empty="No one qualifies yet."
                />
            </Card>
        </div>
    );
};

export default LeaderBoards;
