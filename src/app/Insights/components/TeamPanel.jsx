import React from 'react';
import { fallsMatter, winPct } from '../insights';
import { meetName, meetTitle, ofN, pct, rec, recPct, shortDate, signed1 } from '../format';
import { Card, Note, Point, Points, Table, Tile, Tiles } from './parts';
import LeaderBoards from './LeaderBoards';

const ESCAPE_CAVEAT =
    "Not every escape we give up is a lost ride. Sometimes the plan is to let the opponent up and take them down again, depending on the wrestler and the situation in the bout, and a scoresheet can't tell the two apart.";

const PERIOD_NAMES = ['1st', '2nd', '3rd'];

const sumPins = (list) => list.reduce((a, b) => a + b, 0);

const TeamPanel = ({ t }) => {
    const s = t.scoring;
    const showFalls = fallsMatter(t);
    const pinsWon = sumPins(s.pins.us);
    const minors = t.methods.find((m) => m.method === 'Minor Decision');
    const onePointLosses = t.onePoint.filter((b) => b.result === 'Loss');
    const onePointWins = t.onePoint.filter((b) => b.result === 'Win');
    const starts = t.periodStarts;
    const startRows = [
        { id: 'top', label: 'Top', ...starts.top },
        { id: 'neutral', label: 'Neutral', ...starts.neutral },
        { id: 'bottom', label: 'Bottom', ...starts.bottom },
    ].filter((r) => r.periods);

    return (
        <>
            <Tiles>
                <Tile label="Wrestled bouts" value={rec(t.wrestled)} detail={`${recPct(t.wrestled)} won`} />
                <Tile label="Duals" value={rec(t.dualRecord)} detail={`${t.duals.length} dual${t.duals.length === 1 ? '' : 's'}`} />
                <Tile label="Wins by pin" value={pinsWon} detail={`of ${t.wrestled.w} wins`} />
                <Tile
                    label="Point share"
                    value={pct(t.points.share)}
                    detail={`${t.points.us}–${t.points.them} in match points`}
                />
            </Tiles>

            <div className="ins-grid-2">
                <Card title="Scoring" subtitle="Totals from every wrestled bout's breakdown.">
                    <Table
                        caption={`${t.team.label} scoring, us against them`}
                        columns={[
                            { key: 'label', label: 'Measure', align: 'left' },
                            { key: 'us', label: 'Us' },
                            { key: 'them', label: 'Them' },
                        ]}
                        rows={[
                            { label: 'Takedowns', ...s.takedowns },
                            { label: 'Near-fall points', ...s.nearFall },
                            { label: 'Escapes', ...s.escapes },
                            { label: 'Reversals', ...s.reversals },
                            { label: 'Pins, 1st / 2nd / 3rd', us: s.pins.us.join(' / '), them: s.pins.them.join(' / ') },
                        ]}
                    />
                    <Note>{ESCAPE_CAVEAT}</Note>
                </Card>

                <Card title="What the numbers say">
                    <Points>
                        <Point lead="Takedowns">
                            {rec(s.moreTakedowns)} with more takedowns than the opponent, {rec(s.fewerTakedowns)} with
                            fewer and {rec(s.noTakedown)} with none.
                        </Point>
                        <Point lead="First score">
                            {rec(t.firstScore.us)} ({pct(winPct(t.firstScore.us))}) when we score first,{' '}
                            {rec(t.firstScore.them)} ({pct(winPct(t.firstScore.them))}) when the opponent does.
                        </Point>
                        {t.periods.won + t.periods.lost + t.periods.tied > 0 && (
                            <Point lead="Periods">
                                Periods won–lost by period: {t.periods.byPeriod
                                    .filter((r) => r.won + r.lost + r.tied)
                                    .map((r) => `${PERIOD_NAMES[r.period - 1]} ${r.won}–${r.lost}`)
                                    .join(', ')}
                                {t.periods.tied ? `, with ${t.periods.tied} tied` : ''}.
                            </Point>
                        )}
                        {showFalls && (
                            <Point lead="1st-period falls">
                                {ofN(t.falls.total, t.falls.bouts)} wrestled bouts ended with us pinned in the 1st.
                                In {t.falls.straight} of them the opponent's takedown was the only score before the
                                fall{t.falls.afterLead ? `, and in ${t.falls.afterLead} we had scored first` : ''}.
                            </Point>
                        )}
                        {minors && (
                            <Point lead="Close decisions">
                                {minors.w}–{minors.l} in minor decisions.
                                {onePointLosses.length > 0 &&
                                    ` Lost by a point: ${onePointLosses
                                        .map((b) => `${b.name} ${b.pointsFor}–${b.pointsAgainst}`)
                                        .join(', ')}.`}
                                {onePointWins.length > 0 &&
                                    ` Won by a point: ${onePointWins
                                        .map((b) => `${b.name} ${b.pointsFor}–${b.pointsAgainst}`)
                                        .join(', ')}.`}
                            </Point>
                        )}
                        <Point lead="Leads">
                            Led at some point and lost {t.leads.ledAndLost}; trailed and came back to win{' '}
                            {t.leads.cameBack}.
                        </Point>
                    </Points>
                </Card>
            </div>

            <LeaderBoards t={t} />

            {startRows.length > 0 && (
                <Card
                    title="2nd and 3rd periods by where they started"
                    subtitle="Scoresheets don't record choices, so each period's start comes from its first score: a takedown means neutral, an escape or reversal means the scorer started bottom, near fall means the scorer was on top."
                >
                    <Table
                        caption="Period starts"
                        rowKey={(r) => r.id}
                        columns={[
                            { key: 'label', label: 'We started', align: 'left' },
                            { key: 'periods', label: 'Periods' },
                            { key: 'net', label: 'Points per period, net', render: (r) => signed1(r.net) },
                            { key: 'wl', label: 'Won–lost–tied', render: (r) => `${r.w}–${r.l}–${r.t}` },
                        ]}
                        rows={startRows}
                    />
                </Card>
            )}

            <Card
                title="Meet by meet"
                subtitle="Wrestled bouts at each meet, oldest first. Point share is our part of the match points scored."
            >
                <Table
                    caption="Meet by meet"
                    rowKey={(m) => m.key}
                    columns={[
                        {
                            key: 'meet',
                            label: 'Meet',
                            align: 'left',
                            render: (m) => (
                                <span className="ins-meet" title={meetTitle(m)}>
                                    <span className="ins-meet-date">{shortDate(m.date)}</span> {meetName(m)}
                                    {m.opponents.length > 2 && (
                                        <span className="ins-meet-opponents">{m.opponents.join(', ')}</span>
                                    )}
                                </span>
                            ),
                        },
                        { key: 'wl', label: 'W–L', render: (m) => rec(m) },
                        { key: 'td', label: 'Takedowns', render: (m) => `${m.tdFor}–${m.tdAgainst}` },
                        { key: 'ps', label: 'Point share', render: (m) => pct(m.points.share) },
                        ...(showFalls
                            ? [
                                  {
                                      key: 'p1',
                                      label: 'Pinned in the 1st',
                                      render: (m) => `${m.pinnedFirst} of ${m.w + m.l}`,
                                  },
                              ]
                            : []),
                    ]}
                    rows={t.meets}
                />
            </Card>

            <Card
                title={`Wrestlers with ${t.team.minBouts} or more wrestled bouts`}
                subtitle="Best record first. Takedowns are for–against; point share is the wrestler's part of the match points in their bouts."
            >
                <Table
                    caption={`${t.team.label} wrestlers`}
                    rowKey={(w) => w.id}
                    columns={[
                        {
                            key: 'name',
                            label: 'Wrestler',
                            align: 'left',
                            render: (w) => (
                                <a className="ins-link" href={`/wrestlers/${w.id}`}>
                                    {w.name}
                                </a>
                            ),
                        },
                        { key: 'weights', label: 'Weight', render: (w) => w.weights.join('/') },
                        { key: 'wl', label: 'W–L', render: (w) => rec(w) },
                        { key: 'pins', label: 'Pins' },
                        { key: 'td', label: 'Takedowns', render: (w) => `${w.tdFor}–${w.tdAgainst}` },
                        { key: 'ps', label: 'Point share', render: (w) => pct(w.points.share) },
                        ...(showFalls ? [{ key: 'pinnedFirst', label: 'Pinned in the 1st' }] : []),
                    ]}
                    rows={t.wrestlers}
                    empty="No one has that many wrestled bouts yet."
                />
            </Card>
        </>
    );
};

export default TeamPanel;
