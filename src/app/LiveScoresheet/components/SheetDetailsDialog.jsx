import React, { useEffect, useState } from 'react';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { DIVISION_GIRLS, LEVEL_JV, LEVEL_VARSITY, levelOf } from '../scoring/liveBout';
import { untagged } from '../../common/dualName';
import '../styles/liveScoresheet.css';

/**
 * Fixing what a sheet was set up with: the date, who it was against, where.
 *
 * The weights are not here. Boys or girls decides the whole card, so changing
 * it would mean a different sheet -- that one is started again instead.
 */
export const DualDetailsDialog = ({ open, draft, schools = [], onClose, onSave }) => {
    const [matchDate, setMatchDate] = useState('');
    const [school, setSchool] = useState(null);
    const [schoolText, setSchoolText] = useState('');
    const [venue, setVenue] = useState('Home');
    const [level, setLevel] = useState(LEVEL_VARSITY);

    useEffect(() => {
        if (!open) return;
        const name = untagged(draft.opponentSchool);
        setMatchDate(draft.matchDate || '');
        setSchool(schools.find((s) => s.school_id === draft.opponentSchoolId) || null);
        setSchoolText(name);
        setVenue(draft.venue === 'Away' ? 'Away' : 'Home');
        setLevel(levelOf(draft.level));
        // Filled in once each time it opens, so the school list arriving late
        // cannot wipe out what is being typed.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const name = school ? school.school_name : schoolText.trim();
    const valid = Boolean(matchDate) && Boolean(name);
    const girls = draft.division === DIVISION_GIRLS;

    const save = () =>
        onSave({
            matchDate,
            opponentSchool: name,
            opponentSchoolId: school ? school.school_id : null,
            venue,
            level: girls ? LEVEL_VARSITY : level,
        });

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth className="ls-dialog app-fields">
            <DialogTitle>Dual details</DialogTitle>
            <DialogContent dividers>
                <Stack spacing={3} sx={{ pt: 1 }}>
                    <TextField
                        label="Match date"
                        type="date"
                        value={matchDate}
                        onChange={(e) => setMatchDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        error={!matchDate}
                        helperText={matchDate ? ' ' : 'A date is required.'}
                        fullWidth
                    />
                    <Autocomplete
                        freeSolo
                        options={schools}
                        value={school}
                        onChange={(_event, value) => {
                            if (typeof value === 'string') {
                                setSchool(null);
                                setSchoolText(value);
                            } else {
                                setSchool(value);
                                setSchoolText(value ? value.school_name : '');
                            }
                        }}
                        inputValue={schoolText}
                        onInputChange={(_event, value, reason) => {
                            setSchoolText(value);
                            // Typing unbinds the picked school; picking is handled above.
                            if (reason === 'input') setSchool(null);
                        }}
                        getOptionLabel={(option) => (typeof option === 'string' ? option : option.school_name || '')}
                        isOptionEqualToValue={(option, value) => option.school_id === value.school_id}
                        renderInput={(params) => (
                            <TextField
                                {...params}
                                label="Opponent school"
                                error={!name}
                                helperText={name ? 'Not in the directory? Type it in.' : 'An opponent is required.'}
                            />
                        )}
                    />
                    <Box>
                        <Typography variant="caption" className="ls-field-label">
                            Venue
                        </Typography>
                        <ToggleButtonGroup
                            value={venue}
                            exclusive
                            onChange={(_event, value) => value && setVenue(value)}
                            fullWidth
                            size="small"
                        >
                            <ToggleButton value="Home">Home</ToggleButton>
                            <ToggleButton value="Away">Away</ToggleButton>
                        </ToggleButtonGroup>
                    </Box>
                    {/* Boys only: there is no girls' JV. */}
                    {!girls && (
                        <RadioGroup
                            row
                            aria-label="Level"
                            value={level}
                            onChange={(event) => setLevel(event.target.value)}
                        >
                            <FormControlLabel value={LEVEL_VARSITY} control={<Radio />} label="Varsity" />
                            <FormControlLabel value={LEVEL_JV} control={<Radio />} label="JV" />
                        </RadioGroup>
                    )}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} color="inherit">
                    Cancel
                </Button>
                <Button variant="contained" className="ls-primary-button" disabled={!valid} onClick={save}>
                    Done
                </Button>
            </DialogActions>
        </Dialog>
    );
};

/** A tournament bout's name and date. Its weight and school are on the sheet itself. */
export const TournamentDetailsDialog = ({ open, draft, onClose, onSave }) => {
    const [tournament, setTournament] = useState('');
    const [matchDate, setMatchDate] = useState('');

    useEffect(() => {
        if (!open) return;
        setTournament(draft.tournament || '');
        setMatchDate(draft.matchDate || '');
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const valid = Boolean(tournament.trim()) && Boolean(matchDate);

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth className="ls-dialog app-fields">
            <DialogTitle>Tournament details</DialogTitle>
            <DialogContent dividers>
                <Stack spacing={3} sx={{ pt: 1 }}>
                    <TextField
                        label="Tournament"
                        value={tournament}
                        onChange={(e) => setTournament(e.target.value)}
                        error={!tournament.trim()}
                        helperText={tournament.trim() ? ' ' : 'A tournament name is required.'}
                        fullWidth
                    />
                    <TextField
                        label="Date of this bout"
                        type="date"
                        value={matchDate}
                        onChange={(e) => setMatchDate(e.target.value)}
                        InputLabelProps={{ shrink: true }}
                        error={!matchDate}
                        helperText={matchDate ? ' ' : 'A date is required.'}
                        fullWidth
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
                    onClick={() => onSave({ tournament: tournament.trim(), matchDate })}
                >
                    Done
                </Button>
            </DialogActions>
        </Dialog>
    );
};
