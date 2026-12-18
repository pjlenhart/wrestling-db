import React from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { TEAM_IDS, winPct } from '../insights';
import { meetName, meetTitle, pct, rec, recPct, shortDate } from '../format';
import { Card, FirstScoreChart, Note, Point, PointShareChart, Points, Table } from './parts';

const PERIOD_NAMES = ['1st', '2nd', '3rd'];

/** Our share of the points in each period, '1st 61% · 2nd 64% · 3rd 63%'. */
const periodShares = (t) =>
    t.periodPoints
        .map((p, i) => `${PERIOD_NAMES[i]} ${pct(p.us + p.them ? p.us / (p.us + p.them) : null)}`)
        .join(' · ');

/** One team's strengths and areas to work on. */
const Focus = ({ t }) => (
    <div>
        <h3 className="ins-subhead">{t.team.label}</h3>
        <p className="ins-focus-label">Working</p>
        {t.focus.working.length ? (
            <Points>
                {t.focus.working.map((f) => (
                    <Point key={f.id} lead={f.lead}>
                        {f.text}
                    </Point>
                ))}
            </Points>
        ) : (
            <p className="ins-focus-none">Nothing stands out yet.</p>
        )}
        <p className="ins-focus-label">Work on</p>
        {t.focus.work.length ? (
            <Points className="is-work">
                {t.focus.work.map((f) => (
                    <Point key={f.id} lead={f.lead}>
                        {f.text}
                    </Point>
                ))}
            </Points>
        ) : (
            <p className="ins-focus-none">Nothing stands out yet.</p>
        )}
    </div>
);

const TeamCard = ({ t, onOpen }) => (
    <button type="button" className="ins-team-card" onClick={onOpen}>
        <div className="ins-team-card-head">
            <span className="ins-team-card-name">{t.team.label}</span>
            <ChevronRightIcon className="ins-team-card-go" />
        </div>
        <div className="ins-team-card-main">
            <span className="ins-team-card-value">{rec(t.dualRecord)}</span>
            <span className="ins-team-card-unit">in duals</span>
        </div>
        <dl className="ins-team-card-stats">
            <div>
                <dt>Wrestled bouts</dt>
                <dd>{rec(t.wrestled)}</dd>
            </div>
            <div>
                <dt>All bouts</dt>
                <dd>{rec(t.all)}</dd>
            </div>
            <div>
                <dt>Last meet</dt>
                <dd title={meetTitle(t.lastMeet)}>
                    {t.lastMeet ? `${shortDate(t.lastMeet.date)} · ${meetName(t.lastMeet)}` : '–'}
                </dd>
            </div>
        </dl>
    </button>
);

const SummaryPanel = ({ data, onTeam }) => {
    const teams = TEAM_IDS.map((id) => data.teams[id]).filter((t) => t.bouts.length);
    const { us, them } = data.overall;
    const periods = data.overallPeriods;
    const last = (t) => data.comparison?.teams[t.team.id]?.last;
    // Only say it while it's true for every team.
    const firstScoreDecides = teams.every(
        (t) => winPct(t.firstScore.us) > 0.5 && winPct(t.firstScore.them) < 0.5,
    );

    return (
        <>
            <div className="ins-lead">
                <p>
                    {firstScoreDecides && 'Across all three teams, whoever scores first usually wins the bout. '}
                    We're <strong className="ins-nowrap">{rec(us)}</strong> when we score first and{' '}
                    <strong className="ins-nowrap">{rec(them)}</strong> when
                    they do.
                    {periods.more.w + periods.more.l > 0 && (
                        <>
                            {' '}
                            Win more periods than the opponent and we're{' '}
                            <strong className="ins-nowrap">{rec(periods.more)}</strong>.
                        </>
                    )}
                </p>
            </div>

            <div className="ins-team-cards">
                {teams.map((t) => (
                    <TeamCard key={t.team.id} t={t} onOpen={() => onTeam(t.team.id)} />
                ))}
            </div>

            <Card
                title="Win rate by who scored first"
                subtitle="Wrestled bouts with a scoresheet. Penalty points don't count as the first score."
            >
                <FirstScoreChart
                    rows={teams.map((t) => ({ label: t.team.label, us: t.firstScore.us, them: t.firstScore.them }))}
                />
            </Card>

            <div className="ins-grid-2">
                <Card
                    title="Win the periods, win the bout"
                    subtitle="Regulation periods in wrestled bouts with a scoresheet, and each team's record by who won more of them."
                >
                    <Table
                        caption="Periods won and bout results"
                        rowKey={(t) => t.team.id}
                        columns={[
                            { key: 'team', label: 'Team', align: 'left', render: (t) => t.team.label },
                            {
                                key: 'periods',
                                label: 'Periods W–L–T',
                                render: (t) => `${t.periods.won}–${t.periods.lost}–${t.periods.tied}`,
                            },
                            { key: 'more', label: 'Won more', render: (t) => rec(t.periods.more) },
                            { key: 'even', label: 'Split', render: (t) => rec(t.periods.even) },
                            { key: 'fewer', label: 'Won fewer', render: (t) => rec(t.periods.fewer) },
                        ]}
                        rows={teams}
                    />
                    <p className="ins-small">
                        A period goes to whoever outscored the other in it. The period a bout ends in early, by fall
                        or tech fall, goes to the bout's winner, and a period with no score or an even score is a tie.
                        Overtime isn't counted.
                    </p>
                </Card>

                <Card
                    title="Point share"
                    subtitle="Our part of all the match points scored in wrestled bouts, with each period's share under it."
                >
                    <PointShareChart
                        rows={teams.map((t) => {
                            const before = last(t);
                            return {
                                label: t.team.label,
                                ...t.points,
                                detail: `${periodShares(t)}${
                                    before && before.bouts && before.pointShare !== null
                                        ? ` · last season by now ${pct(before.pointShare)}`
                                        : ''
                                }`,
                            };
                        })}
                    />
                </Card>
            </div>

            <Card
                title="Strengths and areas to work on"
                subtitle="Picked from each team's numbers: what clears the bar for a strength, and what falls short of it."
            >
                <div className="ins-grid-3">
                    {teams.map((t) => (
                        <Focus key={t.team.id} t={t} />
                    ))}
                </div>
            </Card>

            <Card title="At a glance" subtitle="Wrestled bouts only, so forfeits are left out.">
                <Table
                    caption="Each team at a glance"
                    rowKey={(r) => r.team.id}
                    columns={[
                        { key: 'team', label: 'Team', align: 'left', render: (t) => t.team.label },
                        { key: 'wr', label: 'Wrestled W–L', render: (t) => `${rec(t.wrestled)} (${recPct(t.wrestled)})` },
                        {
                            key: 'pins',
                            label: 'Wins by pin',
                            render: (t) => {
                                const pins = t.scoring.pins.us.reduce((a, b) => a + b, 0);
                                return `${pins} of ${t.wrestled.w}`;
                            },
                        },
                        {
                            key: 'td',
                            label: 'Takedowns us–them',
                            render: (t) => `${t.scoring.takedowns.us}–${t.scoring.takedowns.them}`,
                        },
                        { key: 'ps', label: 'Point share', render: (t) => pct(t.points.share) },
                        {
                            key: 'fs',
                            label: 'Won scoring first',
                            render: (t) => pct(winPct(t.firstScore.us)),
                        },
                    ]}
                    rows={teams}
                />
            </Card>

            <Note>
                Nothing here adjusts for opponent strength. A tough tournament or a top-ranked dual
                opponent moves these numbers, so read each meet with its field in mind.
            </Note>
        </>
    );
};

export default SummaryPanel;
