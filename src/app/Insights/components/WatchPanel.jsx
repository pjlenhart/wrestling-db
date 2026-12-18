import React from 'react';
import { TEAM_IDS, WEIGHT_GROUPS } from '../insights';
import { ofN, pct, rec } from '../format';
import { Card, Note, ShareBar, Table } from './parts';

const share = (x, n) => (n ? `${pct(x / n)}` : '–');

/** A record, or a dash when there were no bouts. */
const recOrDash = (r) => (r.w + r.l ? rec(r) : '–');

const PERIOD_NAMES = { 1: '1st', 2: '2nd', 3: '3rd' };

/**
 * What came next after a takedown: the outcomes best to worst for us, in a
 * bar and a key whose swatches stack into a best-to-worst scale. The four
 * steps run from dark maroon (best) to dark gray (worst) for either takedown.
 */
const AfterTd = ({ label, tally, side }) => {
    const ours = side === 'ours';
    const nothing = { label: 'Nothing more that period', n: tally.nothing + tally.other };
    const outcomes = ours
        ? [
              { label: 'We pin', n: tally.pin },
              { label: 'We score near fall', n: tally.nearFall },
              nothing,
              { label: 'They get out', n: tally.out },
          ]
        : [
              { label: 'We get out', n: tally.out },
              nothing,
              { label: 'They score near fall', n: tally.nearFall },
              { label: 'We get pinned', n: tally.pin },
          ];
    const parts = outcomes.map((p, i) => ({ ...p, tone: `rank-${i + 1}` }));
    return (
        <div className="ins-after">
            <div className="ins-after-head">
                <span className="ins-after-label">{label}</span>
                <span className="ins-after-n">{tally.n} takedowns</span>
            </div>
            <ShareBar parts={parts} total={tally.n} />
            <div className="ins-after-scale">
                <span className="ins-scale-end">Best</span>
                <ul className="ins-after-keys" aria-label={`${label}, best outcome to worst`}>
                    {parts.map((p) => (
                        <li key={p.label}>
                            <span className={`ins-scale-step is-${p.tone}`} />
                            {p.label} <strong>{share(p.n, tally.n)}</strong>
                        </li>
                    ))}
                </ul>
                <span className="ins-scale-end">Worst</span>
            </div>
        </div>
    );
};

/** Which weights each group covers, boys and girls. */
const WeightLegend = () => (
    <dl className="ins-weight-legend" aria-label="Weight groups">
        {WEIGHT_GROUPS.boys.map((g, i) => (
            <div key={g.id}>
                <dt>{g.label}</dt>
                <dd>
                    Boys {g.range} <span aria-hidden="true">·</span> Girls {WEIGHT_GROUPS.girls[i].range}
                </dd>
            </div>
        ))}
    </dl>
);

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
                subtitle="The next score in the same period after the opponent's takedown, and after ours. Only the rest of that period counts, so an escape at the start of the next period isn't here. Penalty points are skipped."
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

            <Card
                title="By weight"
                subtitle="Wrestled bouts by weight group. Each group is only a few wrestlers, so treat these as small samples."
            >
                <WeightLegend />
                <div className="ins-grid-3">
                    {teams.map((t) => (
                        <div key={t.team.id}>
                            <h3 className="ins-subhead">{t.team.label}</h3>
                            <Table
                                caption={`${t.team.label} by weight group`}
                                rowKey={(r) => r.id}
                                columns={[
                                    {
                                        key: 'label',
                                        label: 'Group',
                                        align: 'left',
                                        render: (r) => (
                                            <span className="ins-cell-two">
                                                {r.label}
                                                <span className="ins-cell-sub">
                                                    {r.wrestlers} wrestler{r.wrestlers === 1 ? '' : 's'}
                                                </span>
                                            </span>
                                        ),
                                    },
                                    { key: 'wl', label: 'W–L', render: (r) => rec(r) },
                                    { key: 'pct', label: 'Won', render: (r) => share(r.w, r.w + r.l) },
                                    { key: 'ps', label: 'Point share', render: (r) => pct(r.points.share) },
                                ]}
                                rows={t.bands.filter((b) => b.w + b.l)}
                            />
                        </div>
                    ))}
                </div>
                <p className="ins-small">
                    Point share is our part of all the match points scored in those bouts.
                </p>
            </Card>
        </>
    );
};

export default WatchPanel;
