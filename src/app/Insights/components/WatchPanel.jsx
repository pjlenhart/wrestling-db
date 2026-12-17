import React from 'react';
import { TEAM_IDS } from '../insights';
import { ofN, pct, rec } from '../format';
import { Card, Note, ShareBar, Table } from './parts';

const share = (x, n) => (n ? `${pct(x / n)}` : '–');
const shareOf = (x, n) => (n ? `${pct(x / n)} (${x} of ${n})` : '–');

/** A record, or a dash when there were no bouts. */
const recOrDash = (r) => (r.w + r.l ? rec(r) : '–');

const PERIOD_NAMES = { 1: '1st', 2: '2nd', 3: '3rd' };

/** What came next after a takedown, as a bar and the two numbers that matter. */
const AfterTd = ({ label, tally, side }) => {
    const ours = side === 'ours';
    const parts = [
        { label: ours ? 'We pin' : 'We get pinned', n: tally.pin, tone: ours ? 'us' : 'them' },
        { label: ours ? 'We score near fall' : 'They score near fall', n: tally.nearFall, tone: ours ? 'us-soft' : 'them-soft' },
        { label: ours ? 'They get out' : 'We get out', n: tally.out, tone: ours ? 'them-soft' : 'us-soft' },
        { label: 'Nothing more that period', n: tally.nothing + tally.other, tone: 'neutral' },
    ];
    return (
        <div className="ins-after">
            <div className="ins-after-head">
                <span className="ins-after-label">{label}</span>
                <span className="ins-after-n">{tally.n} takedowns</span>
            </div>
            <ShareBar parts={parts} total={tally.n} />
            <ul className="ins-after-keys">
                {parts.map((p) => (
                    <li key={p.label}>
                        <span className={`ins-swatch is-${p.tone}`} />
                        {p.label} <strong>{share(p.n, tally.n)}</strong>
                    </li>
                ))}
            </ul>
        </div>
    );
};

const WatchPanel = ({ data }) => {
    const teams = TEAM_IDS.map((id) => data.teams[id]).filter((t) => t.bouts.length);

    return (
        <>
            <div className="ins-lead">
                <p>
                    Patterns to track as new meets come in. Every number here moves on its own as bouts are
                    recorded.
                </p>
            </div>

            <Card
                title="Points by period"
                subtitle="Points scored and given up in each period, and how many wrestled bouts reached it."
            >
                <div className="ins-grid-3">
                    {teams.map((t) => (
                        <div key={t.team.id}>
                            <h3 className="ins-subhead">{t.team.label}</h3>
                            <Table
                                caption={`${t.team.label} points by period`}
                                rowKey={(r) => r.period}
                                columns={[
                                    { key: 'p', label: 'Period', align: 'left', render: (r) => PERIOD_NAMES[r.period] },
                                    { key: 'pts', label: 'Us–them', render: (r) => `${r.us}–${r.them}` },
                                    { key: 'reached', label: 'Bouts' },
                                ]}
                                rows={t.periodPoints}
                            />
                        </div>
                    ))}
                </div>
            </Card>

            <Card
                title="Right after a takedown"
                subtitle="The next score in the same period after the opponent's takedown, and after ours. Penalty points are skipped."
            >
                <div className="ins-grid-3">
                    {teams.map((t) => (
                        <div key={t.team.id} className="ins-after-team">
                            <h3 className="ins-subhead">{t.team.label}</h3>
                            <AfterTd label="Their takedown" tally={t.afterTakedown.theirs} side="theirs" />
                            <AfterTd label="Our takedown" tally={t.afterTakedown.ours} side="ours" />
                        </div>
                    ))}
                </div>
                <Note>
                    "They get out" after our takedown isn't always a lost ride. Letting an opponent up to take them
                    down again is sometimes the plan, and it varies by wrestler and by the situation in the bout.
                </Note>
            </Card>

            <Card title="Leads" subtitle="Bouts with a scoresheet, by the running score.">
                <Table
                    caption="Leads lost and comebacks"
                    rowKey={(t) => t.team.id}
                    columns={[
                        { key: 'team', label: 'Team', align: 'left', render: (t) => t.team.label },
                        {
                            key: 'lost',
                            label: 'Led and lost',
                            render: (t) =>
                                t.leads.ledAndLost
                                    ? `${t.leads.ledAndLost} (${t.leads.ledAndLostBy
                                          .map((m) => `${m.n} ${m.method === 'Minor Decision' ? 'decision' : m.method.toLowerCase()}${m.n === 1 ? '' : 's'}`)
                                          .join(', ')})`
                                    : '0',
                        },
                        { key: 'came', label: 'Trailed and won', render: (t) => t.leads.cameBack },
                        { key: 'ahead', label: 'Ahead after the 1st', render: (t) => recOrDash(t.leads.afterFirst.ahead) },
                        { key: 'tied', label: 'Tied', render: (t) => recOrDash(t.leads.afterFirst.tied) },
                        { key: 'behind', label: 'Behind', render: (t) => recOrDash(t.leads.afterFirst.behind) },
                    ]}
                    rows={teams}
                />
                <p className="ins-small">
                    The last three columns are the record in bouts that reached the 2nd period, by the score after
                    the 1st.
                </p>
            </Card>

            <Card
                title="First-year wrestlers"
                subtitle="Returning means the wrestler has a wrestled bout on the site from an earlier season."
            >
                <Table
                    caption="Returning and first-year wrestlers"
                    rowKey={(r) => r.key}
                    columns={[
                        { key: 'team', label: 'Team', align: 'left' },
                        { key: 'label', label: 'Group', align: 'left' },
                        { key: 'wrestlers', label: 'Wrestlers' },
                        { key: 'wl', label: 'W–L', render: (r) => rec(r) },
                        { key: 'p1', label: 'Pinned in the 1st', render: (r) => ofN(r.pinnedFirst, r.bouts) },
                    ]}
                    rows={teams.flatMap((t) =>
                        t.experience
                            .filter((r) => r.bouts)
                            .map((r) => ({ ...r, team: t.team.label, key: `${t.team.id}-${r.label}` })),
                    )}
                />
            </Card>

            <Card title="By weight" subtitle="Wrestled record by weight band. Each band is only a few wrestlers, so treat these as small samples.">
                <Table
                    caption="Record by weight band"
                    rowKey={(r) => r.key}
                    columns={[
                        { key: 'team', label: 'Team', align: 'left' },
                        { key: 'label', label: 'Weights', align: 'left' },
                        { key: 'wrestlers', label: 'Wrestlers' },
                        { key: 'wl', label: 'W–L', render: (r) => rec(r) },
                        { key: 'pct', label: 'Won', render: (r) => shareOf(r.w, r.w + r.l) },
                    ]}
                    rows={teams.flatMap((t) =>
                        t.bands
                            .filter((b) => b.w + b.l)
                            .map((b) => ({ ...b, team: t.team.label, key: `${t.team.id}-${b.label}` })),
                    )}
                />
            </Card>
        </>
    );
};

export default WatchPanel;
