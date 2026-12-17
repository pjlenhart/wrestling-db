import React from 'react';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { TEAM_IDS, winPct } from '../insights';
import { meetName, meetTitle, pct, rec, recPct, shortDate } from '../format';
import { Card, FirstScoreChart, Note, Table } from './parts';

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
                        {
                            key: 'p1',
                            label: 'Pinned in the 1st',
                            render: (t) => `${t.falls.total} of ${t.falls.bouts} (${pct(t.falls.bouts ? t.falls.total / t.falls.bouts : null)})`,
                        },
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
