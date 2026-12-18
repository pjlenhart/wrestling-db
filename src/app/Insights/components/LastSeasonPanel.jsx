import React from 'react';
import { TEAM_IDS, TEAMS } from '../insights';
import { dec2, longDate, ofN, pct, rec, recPct, seasonName } from '../format';
import { Card, Note, Table } from './parts';

const ACTION_ROWS = [
    { label: 'Takedowns per bout, us–them', value: (x) => `${dec2(x.tdPerBout.us)}–${dec2(x.tdPerBout.them)}` },
    { label: 'Our share of takedowns', value: (x) => pct(x.tdShare) },
    { label: 'Near-fall points per bout, us–them', value: (x) => `${dec2(x.nfPerBout.us)}–${dec2(x.nfPerBout.them)}` },
    { label: 'Near-fall points given up per opponent takedown', value: (x) => dec2(x.nfGivenPerTheirTd) },
    { label: 'Near-fall points scored per our takedown', value: (x) => dec2(x.nfScoredPerOurTd) },
    { label: 'We escape or reverse, per opponent takedown', value: (x) => dec2(x.weGetOutPerTheirTd) },
    { label: 'They escape or reverse, per our takedown', value: (x) => dec2(x.theyGetOutPerOurTd) },
    { label: 'Pinned in the 1st', value: (x) => pct(x.pinnedFirstOfBreakdowns) },
];

const LastSeasonPanel = ({ data }) => {
    const c = data.comparison;
    if (!c) {
        return (
            <div className="ins-empty">
                There's nothing from last season to compare with yet.
            </div>
        );
    }
    const lastName = seasonName(c.lastSeason);
    const nowName = seasonName(data.season);
    const lastHead = `Through ${longDate(c.lastCutoff)}`;
    const nowHead = `Through ${longDate(c.cutoff)}`;

    return (
        <>
            <div className="ins-lead">
                <p>
                    {nowName} against {lastName}, both through the same date ({longDate(c.cutoff).replace(/, \d{4}$/, '')}),
                    so last year's later meets stay out.
                </p>
            </div>

            {TEAM_IDS.map((id) => {
                const { last, now } = c.teams[id];
                if (!last.bouts && !now.bouts) return null;
                return (
                    <Card key={id} title={TEAMS[id].label}>
                        <Table
                            caption={`${TEAMS[id].label} results, both seasons`}
                            rowKey={(r) => r.label}
                            columns={[
                                { key: 'label', label: 'Results', align: 'left' },
                                { key: 'last', label: lastHead },
                                { key: 'now', label: nowHead },
                            ]}
                            rows={[
                                {
                                    label: 'Wrestled bouts',
                                    last: last.bouts ? `${rec(last)} (${recPct(last)})` : '–',
                                    now: now.bouts ? `${rec(now)} (${recPct(now)})` : '–',
                                },
                                { label: 'Got pinned', last: ofN(last.pinned, last.bouts), now: ofN(now.pinned, now.bouts) },
                                {
                                    label: 'Point share',
                                    last: last.bouts ? pct(last.pointShare) : '–',
                                    now: now.bouts ? pct(now.pointShare) : '–',
                                },
                                { label: 'Wrestlers', last: last.wrestlers || '–', now: now.wrestlers || '–' },
                            ]}
                        />

                        {last.breakdowns > 0 && now.breakdowns > 0 ? (
                            <>
                                <Table
                                    caption={`${TEAMS[id].label} scoring actions, both seasons`}
                                    rowKey={(r) => r.label}
                                    columns={[
                                        { key: 'label', label: 'Scoring actions', align: 'left' },
                                        { key: 'last', label: `${lastName} (${last.breakdowns} bouts)` },
                                        { key: 'now', label: `${nowName} (${now.breakdowns} bouts)` },
                                    ]}
                                    rows={ACTION_ROWS.map((r) => ({ label: r.label, last: r.value(last), now: r.value(now) }))}
                                />
                                <Note>
                                    Opponents escaping or reversing from under us isn't automatically a riding
                                    problem. Letting an opponent up to take them down again is sometimes the plan,
                                    and it varies by wrestler and by the situation in the bout.
                                </Note>
                            </>
                        ) : (
                            <p className="ins-small">
                                {last.bouts
                                    ? `${lastName}'s bouts here have no breakdowns, so there's no scoring-action comparison.`
                                    : `No ${TEAMS[id].label} bouts in ${lastName} by this date.`}
                            </p>
                        )}
                    </Card>
                );
            })}

            {c.duals.length > 0 && (
                <Card title="Same dual both years" subtitle="Team scores against the same school and team.">
                    <Table
                        caption="Same duals both years"
                        rowKey={(d) => d.now.team_match_id}
                        columns={[
                            { key: 'school', label: 'Opponent', align: 'left' },
                            { key: 'team', label: 'Team', align: 'left', render: (d) => TEAMS[d.team].label },
                            {
                                key: 'last',
                                label: lastName,
                                render: (d) => `${d.last.team_score}–${d.last.opponent_score} ${d.last.team_result === 'Win' ? 'W' : 'L'}`,
                            },
                            {
                                key: 'now',
                                label: nowName,
                                render: (d) => `${d.now.team_score}–${d.now.opponent_score} ${d.now.team_result === 'Win' ? 'W' : 'L'}`,
                            },
                        ]}
                        rows={c.duals}
                    />
                </Card>
            )}

            {c.tournaments.map((tn) => (
                <Card
                    key={tn.name}
                    title={`${tn.name}, both years`}
                    subtitle={`Wrestled bouts: ${rec(tn.last)} in ${lastName}, ${rec(tn.now)} in ${nowName}. Below, the wrestlers who were there both times.`}
                >
                    <Table
                        caption={`${tn.name}, same wrestlers both years`}
                        rowKey={(r) => r.id}
                        columns={[
                            { key: 'name', label: 'Wrestler', align: 'left' },
                            { key: 'last', label: lastName, render: (r) => rec(r.last) },
                            { key: 'now', label: nowName, render: (r) => rec(r.now) },
                        ]}
                        rows={
                            tn.rows.length
                                ? [...tn.rows, { id: 'together', name: 'Together', last: tn.together.last, now: tn.together.now }]
                                : []
                        }
                        empty="No one wrestled there both years."
                    />
                </Card>
            ))}

            <Note>
                Last season's tournament bouts have results only, so its scoring actions come from duals. Its
                girls' bouts have no breakdowns at all. Nothing here adjusts for opponent strength, which can
                change a lot between seasons, even at the same event.
            </Note>
        </>
    );
};

export default LastSeasonPanel;
