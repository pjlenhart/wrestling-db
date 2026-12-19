import React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import CircularProgress from '@mui/material/CircularProgress';
import Snackbar from '@mui/material/Snackbar';
import RefreshIcon from '@mui/icons-material/Refresh';
import PageHero from '../../common/Header/PageHero';
import { clock, longDate, seasonName, shortDate } from '../format';
import { LEADER_MIN_PERIODS } from '../insights';
import SummaryPanel from './SummaryPanel';
import TeamPanel from './TeamPanel';
import WatchPanel from './WatchPanel';
import LastSeasonPanel from './LastSeasonPanel';
import '../../common/styles/globalStyles.css';
import '../styles/insightsStyles.css';

export const TABS = [
    { id: 'summary', label: 'Summary' },
    { id: 'varsity', label: 'Varsity Boys' },
    { id: 'girls', label: 'Girls' },
    { id: 'jv', label: 'JV Boys' },
    { id: 'watch', label: 'Keep an Eye On' },
    { id: 'last', label: 'Last Season' },
];

const LiveBar = ({ data, updatedAt, refreshing, onRefresh }) => (
    <div className="ins-live">
        <span className="ins-live-badge">
            <span className="ins-live-dot" aria-hidden="true" />
            Live
        </span>
        <span className="ins-live-text">
            {data.latest ? `Through ${longDate(data.latest)}` : 'No bouts yet'}
            {updatedAt && <span className="ins-live-checked"> · checked {clock(updatedAt)}</span>}
        </span>
        <button type="button" className="ins-live-refresh" onClick={onRefresh} disabled={refreshing}>
            <RefreshIcon className={refreshing ? 'is-spinning' : ''} fontSize="small" />
            <span>{refreshing ? 'Updating' : 'Refresh'}</span>
        </button>
    </div>
);

const HowCounted = ({ data }) => (
    <details className="ins-how">
        <summary>How the numbers are counted</summary>
        <ul>
            <li>
                Every {seasonName(data.season)} bout and scoresheet on thswrestlingdb.com:{' '}
                {data.bouts.length} bouts so far, {data.tournamentBouts} at tournaments and the rest in{' '}
                {data.dualCount} duals ({shortDate(data.first)} to {shortDate(data.latest)}). The page checks for
                newly recorded sheets every minute while it's open.
            </li>
            <li>
                Bouts are sorted into Varsity Boys, Girls and JV Boys the same way as the Home page leaderboards.
                JV duals are the ones tagged (JV); a JV tournament has JV in its name.
            </li>
            <li>Wrestled bouts leave out forfeits and byes. Exhibitions aren't recorded, so they aren't counted.</li>
            <li>
                Who scored first, points by period, leads and what follows a takedown come from the scoresheet's
                scoring order. Penalty points don't count as the first score.
            </li>
            <li>
                Point share is our part of all the match points scored in wrestled bouts, from each bout's
                final score. A fall ends the scoring, so an early pin leaves few points either way.
            </li>
            <li>
                A period goes to whoever outscored the other in it. The period a bout ends in early (fall, tech fall,
                default, DQ) goes to the bout's winner, and a scoreless or even period is a tie. Overtime isn't
                counted.
            </li>
            <li>
                Weight groups: lightweights are boys 106–132 and girls 100–120, middleweights boys 138–165 and girls
                125–145, heavyweights boys 175 and up and girls 155 and up.
            </li>
            <li>
                Strengths and areas to work on come from fixed checks on each team's numbers, with a minimum
                number of bouts or takedowns behind each one. 1st-period falls are shown for a team only when at
                least one wrestled bout in five ends that way.
            </li>
            <li>
                Kings and Queens of Defense and Offense rank each team's wrestlers with enough wrestled bouts (3, or 2
                for JV). Periods on the mat count the period a bout ended in when it ended early, so a quick pin
                gives an opponent little time to score; the takedowns-given-up rate needs {LEADER_MIN_PERIODS} periods.
                Escapes aren't held against anyone. Close is the next two after the leader.
            </li>
            <li>Fall times aren't recorded, so nothing here says how quickly a fall came.</li>
        </ul>
    </details>
);

const Insights = ({ season, data, error, tab, onTab, updatedAt, refreshing, onRefresh, notice, onDismissNotice }) => {
    const hasBouts = data && data.bouts.length > 0;
    const teamTab = ['varsity', 'girls', 'jv'].includes(tab);

    return (
        <Box className="modern-page insights-page">
            <PageHero
                title="Insights"
                subtitle={`What the data says about the ${seasonName(season)} season, updated as results come in`}
            />

            <Container maxWidth="lg" className="page-content ins-content">
                {!data && !error && (
                    <div className="ins-loading">
                        <CircularProgress size={28} />
                        <span>Crunching every bout of the season…</span>
                    </div>
                )}
                {error && <div className="ins-empty">{error}</div>}

                {data && (
                    <>
                        <LiveBar data={data} updatedAt={updatedAt} refreshing={refreshing} onRefresh={onRefresh} />

                        {!hasBouts && (
                            <div className="ins-empty">
                                No {seasonName(season)} bouts are on the site yet. This page fills in on its own
                                once the first meet is scored.
                            </div>
                        )}

                        {hasBouts && (
                            <>
                                <nav className="segmented-tabs ins-tabs" aria-label="Insights sections">
                                    {TABS.map((t) => (
                                        <button
                                            type="button"
                                            key={t.id}
                                            className={`segmented-tab${tab === t.id ? ' active' : ''}`}
                                            aria-pressed={tab === t.id}
                                            onClick={() => onTab(t.id)}
                                        >
                                            {t.label}
                                        </button>
                                    ))}
                                </nav>

                                <div className="ins-panel">
                                    {tab === 'summary' && <SummaryPanel data={data} onTeam={onTab} />}
                                    {teamTab &&
                                        (data.teams[tab].bouts.length ? (
                                            <TeamPanel t={data.teams[tab]} />
                                        ) : (
                                            <div className="ins-empty">No {TABS.find((t) => t.id === tab).label} bouts yet this season.</div>
                                        ))}
                                    {tab === 'watch' && <WatchPanel data={data} />}
                                    {tab === 'last' && <LastSeasonPanel data={data} />}
                                </div>

                                <HowCounted data={data} />
                            </>
                        )}
                    </>
                )}
            </Container>

            <Snackbar
                open={Boolean(notice)}
                autoHideDuration={8000}
                onClose={onDismissNotice}
                message={notice}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            />
        </Box>
    );
};

export default Insights;
