import React, { useState } from 'react';
import Alert from '@mui/material/Alert';
import AlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { isDecided } from '../scoring/liveBout';
import '../styles/liveScoresheet.css';

/**
 * Finishing a dual.
 *
 * On a photographed sheet the team score is written down independently, and
 * checking it against what the bouts add up to is what catches a misread. A
 * live sheet computes that number itself, so the check would be circular --
 * which is why the official score is asked for here instead. It comes off the
 * scorer's book, and a disagreement means something in the card is wrong.
 *
 * A dual that ties is settled by tiebreaking criteria, and the team that wins
 * them gets one team point (30-30 lost on criteria is 30-31). No bout carries
 * that point, so the scorer says who won it here.
 *
 * Team point deductions are marked on the bout they happened at, and `dual`
 * already has them taken off. They are listed here so the total can be checked
 * against the book, and a tie means a tie after them.
 *
 * `editing` is a saved sheet being corrected: the book's score and the
 * tiebreaker start as they were saved, and finishing saves over it.
 */
const asField = (value) => (value === null || value === undefined ? '' : String(value));

const SubmitDialog = ({ open, draft, dual, onClose, onConfirm, editing = false }) => {
    const [ourScore, setOurScore] = useState(asField(draft.officialOurScore));
    const [opponentScore, setOpponentScore] = useState(asField(draft.officialOpponentScore));
    const [acknowledged, setAcknowledged] = useState(false);
    const [tiebreakWinner, setTiebreakWinner] = useState(draft.tiebreakWinner || null);

    const undecided = (draft.bouts || []).filter((bout) => !isDecided(bout));
    const opponent = draft.opponentSchool || 'Opponent';

    const deductions = dual.deductions || [];
    const boutsOurs = dual.boutsOurScore ?? dual.ourScore;
    const boutsTheirs = dual.boutsOpponentScore ?? dual.opponentScore;

    const tied = (draft.bouts || []).some(isDecided) && dual.ourScore === dual.opponentScore;
    const finalOurs = dual.ourScore + (tied && tiebreakWinner === 'ours' ? 1 : 0);
    const finalTheirs = dual.opponentScore + (tied && tiebreakWinner === 'theirs' ? 1 : 0);
    const tiebroken = tied && Boolean(tiebreakWinner);

    const finalLabel = [deductions.length ? 'after deductions' : null, tiebroken ? 'with the tiebreaker' : null]
        .filter(Boolean)
        .join(' and ');

    const entered = ourScore !== '' && opponentScore !== '';
    const mismatch = entered && (Number(ourScore) !== finalOurs || Number(opponentScore) !== finalTheirs);

    const blocked = (mismatch && !acknowledged) || dual.errors.length > 0 || (tied && !tiebreakWinner);

    const confirm = () =>
        onConfirm({
            officialOurScore: ourScore === '' ? null : Number(ourScore),
            officialOpponentScore: opponentScore === '' ? null : Number(opponentScore),
            tiebreakWinner: tied ? tiebreakWinner : null,
        });

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth className="ls-dialog app-fields">
            <DialogTitle>{editing ? 'Save changes to this dual' : 'Finish this dual'}</DialogTitle>
            <DialogContent dividers>
                <Box className="ls-submit-score">
                    <Box>
                        <Typography variant="caption" color="text.secondary">
                            Bouts add up to
                        </Typography>
                        <Typography className="ls-submit-score-value">
                            {boutsOurs} &ndash; {boutsTheirs}
                        </Typography>
                    </Box>
                    {finalLabel && (
                        <Box>
                            <Typography variant="caption" color="text.secondary">
                                Final, {finalLabel}
                            </Typography>
                            <Typography className="ls-submit-score-value">
                                {finalOurs} &ndash; {finalTheirs}
                            </Typography>
                        </Box>
                    )}
                </Box>

                {deductions.length > 0 && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                        <AlertTitle>Team point deductions</AlertTitle>
                        {deductions.map((deduction, index) => (
                            <div key={deduction.id || index}>
                                {deduction.side === 'ours' ? 'Towson' : opponent} &minus;{deduction.points} at{' '}
                                {deduction.weight}
                                {deduction.reason ? ` (${deduction.reason})` : ''}
                            </div>
                        ))}
                    </Alert>
                )}

                {tied && (
                    <Alert severity={tiebreakWinner ? 'success' : 'warning'} sx={{ mb: 2 }}>
                        <AlertTitle>
                            {deductions.length
                                ? 'The score is tied after deductions. Who won the tiebreaker?'
                                : 'The bouts are tied. Who won the tiebreaker?'}
                        </AlertTitle>
                        <Typography variant="body2" sx={{ mb: 1 }}>
                            The winner gets one team point.
                        </Typography>
                        <ToggleButtonGroup
                            exclusive
                            size="small"
                            value={tiebreakWinner}
                            onChange={(_e, value) => {
                                setTiebreakWinner(value);
                                setAcknowledged(false);
                            }}
                        >
                            <ToggleButton value="ours">Towson</ToggleButton>
                            <ToggleButton value="theirs">{opponent}</ToggleButton>
                        </ToggleButtonGroup>
                    </Alert>
                )}

                {dual.errors.length > 0 && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        <AlertTitle>These bouts cannot be scored</AlertTitle>
                        {dual.errors.map((message, index) => (
                            <div key={index}>{message}</div>
                        ))}
                    </Alert>
                )}

                {dual.warnings.length > 0 && (
                    <Alert severity="warning" sx={{ mb: 2 }}>
                        <AlertTitle>Worth a look</AlertTitle>
                        {dual.warnings.map((message, index) => (
                            <div key={index}>{message}</div>
                        ))}
                    </Alert>
                )}

                {undecided.length > 0 && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                        {undecided.length} bout{undecided.length === 1 ? '' : 's'} not marked final yet:{' '}
                        {undecided.map((bout) => bout.weight).join(', ')}. They will not count toward the score.
                    </Alert>
                )}

                <Typography variant="body2" sx={{ mb: 2 }}>
                    Enter the final score from the official book. If it disagrees with the bouts above, something
                    in the card is wrong.
                </Typography>

                <Stack direction="row" spacing={2}>
                    <TextField
                        label="Our score"
                        type="number"
                        value={ourScore}
                        onChange={(e) => {
                            setOurScore(e.target.value);
                            setAcknowledged(false);
                        }}
                        size="small"
                        fullWidth
                    />
                    <TextField
                        label="Their score"
                        type="number"
                        value={opponentScore}
                        onChange={(e) => {
                            setOpponentScore(e.target.value);
                            setAcknowledged(false);
                        }}
                        size="small"
                        fullWidth
                    />
                </Stack>

                {mismatch && (
                    <Alert
                        severity="error"
                        sx={{ mt: 2 }}
                        action={
                            <Button color="inherit" size="small" onClick={() => setAcknowledged(true)}>
                                Save anyway
                            </Button>
                        }
                    >
                        The book says {ourScore}&ndash;{opponentScore}, but the bouts add up to {finalOurs}
                        &ndash;{finalTheirs}{finalLabel ? ` ${finalLabel}` : ''}.
                    </Alert>
                )}

                {mismatch && acknowledged && (
                    <Alert severity="warning" sx={{ mt: 2 }}>
                        Saving with a score that does not reconcile.
                    </Alert>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} color="inherit">
                    Keep scoring
                </Button>
                <Button onClick={confirm} variant="contained" className="ls-primary-button" disabled={blocked}>
                    {editing ? 'Save changes' : 'Finish dual'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default SubmitDialog;
