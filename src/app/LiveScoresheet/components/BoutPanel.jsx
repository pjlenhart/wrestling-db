import React, { useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';
import HistoryIcon from '@mui/icons-material/History';
import UndoIcon from '@mui/icons-material/Undo';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import ScoringPad from './ScoringPad';
import ScoringHelp from './ScoringHelp';
import {
    BOUT_FINAL,
    BOUT_IN_PROGRESS,
    MAX_DEDUCTION,
    PERIOD_ORDER,
    SIDE_BOTH,
    SIDE_OURS,
    SIDE_THEIRS,
    boutReadiness,
    boutScore,
    describeToken,
    isDecided,
    isTerminalToken,
} from '../scoring/liveBout';
import '../styles/liveScoresheet.css';

const PERIOD_LABELS = { 1: '1st', 2: '2nd', 3: '3rd', SV: 'SV', TB1: 'TB1', TB2: 'TB2', UTB: 'UTB' };

const FORFEIT_OPTIONS = [
    { value: SIDE_OURS, label: 'We forfeit' },
    { value: SIDE_THEIRS, label: 'They forfeit' },
    { value: SIDE_BOTH, label: 'Double forfeit' },
];

const forfeitNote = (forfeit) => {
    if (forfeit === SIDE_OURS) {
        return 'We forfeited this weight — six team points to the opponent, and nothing is recorded for our roster.';
    }
    if (forfeit === SIDE_THEIRS) {
        return 'The opponent forfeited — six team points to us.';
    }
    return 'Neither team wrestled this weight. A double forfeit is worth nothing to either side.';
};

/** 'Towson −1 (unsportsmanlike, coach)' */
export const describeDeduction = (deduction, opponentTeam) =>
    `${deduction.side === SIDE_OURS ? 'Towson' : opponentTeam} −${deduction.points}` +
    (deduction.reason ? ` (${deduction.reason})` : '');

/**
 * Taking team points off a team for misconduct.
 *
 * Asked for in a dialog rather than a one-tap button: it is rare, it is never
 * mid-scramble, and a stray tap that quietly cost a team a point would be far
 * harder to notice than a missing one.
 */
const DeductionDialog = ({ open, weight, opponentTeam, onClose, onSave }) => {
    const [side, setSide] = useState(SIDE_OURS);
    const [points, setPoints] = useState('1');
    const [reason, setReason] = useState('');

    useEffect(() => {
        if (open) {
            setSide(SIDE_OURS);
            setPoints('1');
            setReason('');
        }
    }, [open]);

    const value = Number(points);
    const valid = Number.isInteger(value) && value >= 1 && value <= MAX_DEDUCTION;

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth className="ls-dialog app-fields">
            <DialogTitle>Team point deduction &mdash; {weight} lbs</DialogTitle>
            <DialogContent dividers>
                <Typography variant="body2" sx={{ mb: 2 }}>
                    For misconduct the referee took team points for, such as unsportsmanlike conduct by a coach. It
                    comes off that team&rsquo;s score and leaves this bout&rsquo;s result alone.
                </Typography>
                <Typography variant="caption" className="ls-field-label">
                    Taken off
                </Typography>
                <ToggleButtonGroup
                    exclusive
                    size="small"
                    value={side}
                    onChange={(_e, next) => next && setSide(next)}
                    className="ls-forfeit-group"
                    sx={{ mb: 2 }}
                >
                    <ToggleButton value={SIDE_OURS}>Towson</ToggleButton>
                    <ToggleButton value={SIDE_THEIRS}>{opponentTeam}</ToggleButton>
                </ToggleButtonGroup>
                <Stack spacing={2}>
                    <TextField
                        label="Team points"
                        type="number"
                        size="small"
                        value={points}
                        onChange={(e) => setPoints(e.target.value)}
                        inputProps={{ min: 1, max: MAX_DEDUCTION, step: 1 }}
                        error={!valid}
                        helperText={valid ? undefined : `A whole number from 1 to ${MAX_DEDUCTION}`}
                    />
                    <TextField
                        label="Reason (optional)"
                        size="small"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Unsportsmanlike conduct, coach"
                        inputProps={{ maxLength: 100 }}
                    />
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} color="inherit">
                    Cancel
                </Button>
                <Button
                    variant="contained"
                    className="ls-primary-button"
                    disabled={!valid}
                    onClick={() => onSave({ side, points: value, reason })}
                >
                    Deduct
                </Button>
            </DialogActions>
        </Dialog>
    );
};

/**
 * One bout: names, the scoring pad, and how it ended.
 *
 * Duals and tournament sheets share this. The props after `readOnly` are what
 * a tournament changes -- which forfeits it can have, no team points, and
 * `children` in place of the pad when a quick result is being typed instead.
 *
 * Team point deductions are a dual's: the control only appears when
 * `onAddDeduction` is passed, which a tournament never does.
 */
const BoutPanel = ({
    bout,
    roster,
    rules,
    result,
    onScore,
    onUndo,
    onRemoveEvent,
    onSetWrestler,
    onSetOpponent,
    onSetForfeit,
    onSetStatus,
    onSetWinner,
    onAddDeduction,
    onRemoveDeduction,
    opponentTeam = 'Opponent',
    readOnly,
    forfeitOptions = FORFEIT_OPTIONS,
    describeForfeit = forfeitNote,
    showTeamPoints = true,
    showFinal = true,
    finalPrompt = 'That ends the bout. Mark it final so it counts toward the team score.',
    helpSteps,
    helpStartsOpen,
    children,
}) => {
    const [period, setPeriod] = useState('1');
    const [logOpen, setLogOpen] = useState(false);
    const [deductionOpen, setDeductionOpen] = useState(false);

    // Back to the first period whenever the bout changes. Carrying the previous
    // bout's period across is silent and easy to miss -- the marks land in the
    // right bout but the wrong column, which only shows up as a strange period
    // on the finished result.
    useEffect(() => {
        setPeriod('1');
    }, [bout.weight]);

    const score = boutScore(bout);
    const decided = isDecided(bout);
    const deductions = bout.deductions || [];
    const canDeduct = !readOnly && typeof onAddDeduction === 'function';
    const conceded = Boolean(bout.forfeit);
    const selectedWrestler = roster.find((w) => w.wrestler_id === bout.wrestlerId) || null;

    const ourName = bout.wrestler || 'Our wrestler';
    const theirName = bout.opponent || 'Opponent';

    // A bout with a pin, DQ or default on it is over. Saying so is the single
    // most useful nudge for someone who has not scored before -- the score is
    // only counted once the bout is marked final.
    const endingMark = bout.events.find((event) => isTerminalToken(event.token));
    const readiness = boutReadiness(bout);

    // Nothing can be scored onto a bout nobody has identified yet. A tap that
    // lands on a blank row is invisible until the dual fails to add up, and by
    // then there is no way to know which bout it belonged to.
    const identified = Boolean(String(bout.wrestler || '').trim() || String(bout.opponent || '').trim());
    const padDisabled = readOnly || !identified;
    const promptFinal =
        Boolean(endingMark) && bout.status !== BOUT_FINAL && !conceded && !readOnly && readiness.ready;

    // A disqualification or default cannot be settled by the score, so the
    // engine refuses it outright until a winner is named.
    const needsWinner = Boolean(
        !result &&
            decided &&
            bout.events.some((e) => e.token === 'DQ' || e.token === 'Def') &&
            !bout.winner,
    );

    return (
        <Paper className="ls-bout-panel app-fields" elevation={0}>
            <Box className="ls-bout-head">
                <Typography className="ls-bout-weight">{bout.weight}</Typography>
                <Chip
                    size="small"
                    label={conceded ? forfeitOptions.find((o) => o.value === bout.forfeit)?.label : bout.status}
                    color={decided ? 'success' : 'default'}
                    variant={decided ? 'filled' : 'outlined'}
                />
                <Box sx={{ flexGrow: 1 }} />
                {result && result.result && (
                    <Typography className="ls-bout-result" component="span">
                        {result.result === 'Win' ? 'W' : 'L'} &middot; {result.method}
                        {showTeamPoints && (
                            <>
                                {' '}&middot;{' '}
                                {result.result === 'Win' ? result.teamPointsFor : result.teamPointsAgainst} team pts
                            </>
                        )}
                    </Typography>
                )}
            </Box>

            {!readOnly && (
                <ScoringHelp
                    rules={rules}
                    steps={helpSteps}
                    showTeamPoints={showTeamPoints}
                    startOpen={helpStartsOpen}
                />
            )}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} className="ls-bout-names">
                {/* A strict picklist, not free text: picking from the roster is
                    what binds wrestler_id, and that id is what ties the bout to
                    a wrestler rather than to a string that has to be matched
                    back later. Typing only filters. */}
                {roster.length ? (
                    <Autocomplete
                        options={roster}
                        value={selectedWrestler}
                        onChange={(_e, value) => onSetWrestler(bout.weight, value)}
                        getOptionLabel={(option) => option.wrestler_name || ''}
                        isOptionEqualToValue={(option, value) => option.wrestler_id === value.wrestler_id}
                        disabled={readOnly}
                        fullWidth
                        size="small"
                        renderInput={(params) => <TextField {...params} label="Our wrestler" />}
                    />
                ) : (
                    <TextField
                        label="Our wrestler"
                        value={bout.wrestler}
                        onChange={(e) => onSetWrestler(bout.weight, e.target.value)}
                        disabled={readOnly}
                        fullWidth
                        size="small"
                        helperText={readOnly ? undefined : 'Roster unavailable — type the name'}
                    />
                )}
                <TextField
                    label="Opponent"
                    value={bout.opponent}
                    onChange={(e) => onSetOpponent(bout.weight, e.target.value)}
                    disabled={readOnly}
                    fullWidth
                    size="small"
                />
            </Stack>

            {conceded ? (
                <Alert severity="info" className="ls-bout-note">
                    {describeForfeit(bout.forfeit)}
                </Alert>
            ) : children ? (
                children
            ) : readOnly ? (
                /* Reading a finished dual, not scoring one. The pad, the period
                   selector and the forfeit controls are all things you would
                   press, so none of them belong here -- what a reader wants is
                   what happened, in words. */
                <Box className="ls-readonly-log">
                    <Typography variant="caption" className="ls-field-label">
                        What happened
                    </Typography>
                    {bout.events.length ? (
                        <Box className="ls-log-list">
                            {bout.events.map((event) => (
                                <Box
                                    key={event.id}
                                    className={`ls-log-row ${
                                        event.side === SIDE_OURS ? 'ls-log-ours' : 'ls-log-theirs'
                                    }`}
                                >
                                    <span className="ls-log-period">{PERIOD_LABELS[event.period]}</span>
                                    <span className="ls-log-who">
                                        {event.side === SIDE_OURS ? ourName : theirName}
                                    </span>
                                    <span className="ls-log-what">{describeToken(event.token, rules)}</span>
                                </Box>
                            ))}
                        </Box>
                    ) : (
                        <Typography variant="body2" color="text.secondary">
                            Nothing was scored in this bout.
                        </Typography>
                    )}
                </Box>
            ) : (
                <>
                    <Box className="ls-period-row">
                        <Typography variant="caption" className="ls-field-label">
                            Scoring in
                        </Typography>
                        <ToggleButtonGroup
                            value={period}
                            exclusive
                            onChange={(_e, value) => value && setPeriod(value)}
                            size="small"
                            className="ls-period-group"
                        >
                            {PERIOD_ORDER.map((column) => (
                                <ToggleButton key={column} value={column} disabled={readOnly}>
                                    {PERIOD_LABELS[column]}
                                </ToggleButton>
                            ))}
                        </ToggleButtonGroup>
                    </Box>

                    <ScoringPad
                        bout={bout}
                        rules={rules}
                        period={period}
                        score={score}
                        onScore={(entry) => onScore(bout.weight, entry)}
                        disabled={padDisabled}
                        hint={
                            identified
                                ? 'Tap what happened, under the wrestler who earned it.'
                                : 'Pick our wrestler or type the opponent before scoring.'
                        }
                    />

                    {promptFinal && (
                        <Alert
                            severity="success"
                            className="ls-bout-note"
                            action={
                                <Button
                                    color="inherit"
                                    size="small"
                                    onClick={() => onSetStatus(bout.weight, BOUT_FINAL)}
                                >
                                    Mark final
                                </Button>
                            }
                        >
                            {finalPrompt}
                        </Alert>
                    )}

                    {/* Undo stays on the surface because it is used mid-scramble;
                        the full log is a dialog so the pad fits on one screen. */}
                    <Box className="ls-log-bar">
                        <Button
                            size="small"
                            startIcon={<UndoIcon />}
                            onClick={() => onUndo(bout.weight)}
                            disabled={readOnly || !bout.events.length}
                        >
                            Undo
                        </Button>
                        <Button
                            size="small"
                            startIcon={<HistoryIcon />}
                            onClick={() => setLogOpen(true)}
                            disabled={!bout.events.length}
                        >
                            What has happened ({bout.events.length})
                        </Button>
                    </Box>

                    <Dialog open={logOpen} onClose={() => setLogOpen(false)} maxWidth="xs" fullWidth>
                        <DialogTitle className="ls-log-title">
                            {bout.weight} lbs &mdash; what has happened
                        </DialogTitle>
                        <DialogContent dividers>
                            {bout.events.length ? (
                                <Box className="ls-log-list">
                                    {bout.events.map((event) => (
                                        <Box
                                            key={event.id}
                                            className={`ls-log-row ${
                                                event.side === SIDE_OURS ? 'ls-log-ours' : 'ls-log-theirs'
                                            }`}
                                        >
                                            <span className="ls-log-period">{PERIOD_LABELS[event.period]}</span>
                                            <span className="ls-log-who">
                                                {event.side === SIDE_OURS ? ourName : theirName}
                                            </span>
                                            <span className="ls-log-what">
                                                {describeToken(event.token, rules)}
                                            </span>
                                            {!readOnly && (
                                                <IconButton
                                                    size="small"
                                                    className="ls-log-remove"
                                                    onClick={() => onRemoveEvent(bout.weight, event.id)}
                                                    aria-label="Remove this"
                                                >
                                                    <CloseIcon sx={{ fontSize: 14 }} />
                                                </IconButton>
                                            )}
                                        </Box>
                                    ))}
                                </Box>
                            ) : (
                                <Typography variant="body2" color="text.secondary">
                                    Nothing scored yet.
                                </Typography>
                            )}
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => setLogOpen(false)}>Close</Button>
                        </DialogActions>
                    </Dialog>
                </>
            )}

            {needsWinner && (
                <Alert severity="warning" className="ls-bout-note">
                    A disqualification or default cannot be settled by the score. Who won?
                    <Box sx={{ mt: 1 }}>
                        <Button size="small" onClick={() => onSetWinner(bout.weight, SIDE_OURS)}>
                            {ourName}
                        </Button>
                        <Button size="small" onClick={() => onSetWinner(bout.weight, SIDE_THEIRS)}>
                            {theirName}
                        </Button>
                    </Box>
                </Alert>
            )}

            {!readOnly && (
            <Box className="ls-bout-actions">
                <Box className="ls-forfeit">
                    <Typography variant="caption" className="ls-field-label">
                        Nobody wrestled?
                    </Typography>
                    <ToggleButtonGroup
                        value={bout.forfeit}
                        exclusive
                        size="small"
                        onChange={(_e, value) => onSetForfeit(bout.weight, value)}
                        className="ls-forfeit-group"
                    >
                        {forfeitOptions.map((option) => (
                            <ToggleButton key={option.value} value={option.value} disabled={readOnly}>
                                {option.label}
                            </ToggleButton>
                        ))}
                    </ToggleButtonGroup>
                </Box>

                <Box sx={{ flexGrow: 1 }} />

                {!conceded && showFinal && (
                    <Box className="ls-final">
                        {!readiness.ready && bout.status !== BOUT_FINAL && (
                            <Typography variant="caption" className="ls-final-reason">
                                First {readiness.reason}.
                            </Typography>
                        )}
                        <Button
                            variant={bout.status === BOUT_FINAL ? 'outlined' : 'contained'}
                            startIcon={<CheckCircleOutlineIcon />}
                            disabled={readOnly || (!readiness.ready && bout.status !== BOUT_FINAL)}
                            className={bout.status === BOUT_FINAL ? '' : 'ls-primary-button'}
                            onClick={() =>
                                onSetStatus(
                                    bout.weight,
                                    bout.status === BOUT_FINAL ? BOUT_IN_PROGRESS : BOUT_FINAL,
                                )
                            }
                        >
                            {bout.status === BOUT_FINAL ? 'Reopen bout' : 'Bout final'}
                        </Button>
                    </Box>
                )}
            </Box>
            )}

            {canDeduct ? (
                <Box className="ls-deductions">
                    <Typography variant="caption" className="ls-field-label">
                        Team point deduction
                    </Typography>
                    {deductions.map((deduction) => (
                        <Chip
                            key={deduction.id}
                            size="small"
                            color="error"
                            variant="outlined"
                            label={describeDeduction(deduction, opponentTeam)}
                            onDelete={() => onRemoveDeduction(bout.weight, deduction.id)}
                        />
                    ))}
                    <Button
                        size="small"
                        color="inherit"
                        startIcon={<RemoveCircleOutlineIcon />}
                        onClick={() => setDeductionOpen(true)}
                    >
                        Deduct team points
                    </Button>
                    <DeductionDialog
                        open={deductionOpen}
                        weight={bout.weight}
                        opponentTeam={opponentTeam}
                        onClose={() => setDeductionOpen(false)}
                        onSave={(deduction) => {
                            onAddDeduction(bout.weight, deduction);
                            setDeductionOpen(false);
                        }}
                    />
                </Box>
            ) : (
                deductions.length > 0 && (
                    <Alert severity="warning" className="ls-bout-note">
                        {deductions.map((deduction, index) => (
                            <div key={deduction.id || index}>
                                Team point deduction: {describeDeduction(deduction, opponentTeam)}
                            </div>
                        ))}
                    </Alert>
                )
            )}

            {result && result.warnings.length > 0 && (
                <Alert severity="warning" className="ls-bout-note">
                    {result.warnings.map((warning, index) => (
                        <div key={index}>{warning}</div>
                    ))}
                </Alert>
            )}
        </Paper>
    );
};

export default BoutPanel;

export { PERIOD_LABELS };
