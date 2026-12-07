import React from 'react';
import ListSubheader from '@mui/material/ListSubheader';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import { WEIGHT_DIVISIONS, weightKey } from '../scoring/liveBout';

/**
 * A weight picker with the boys' ladder first and the girls' below it.
 *
 * The value is a weight key (`boys:120`, `girls:120`), because the two ladders
 * share 120 and 190; the closed field still shows just the number.
 *
 * Select reads its options as direct children, so the list is built flat
 * rather than grouped in fragments.
 */
const WeightSelect = ({ value, onChange, ...fieldProps }) => {
    const options = [];
    for (const division of WEIGHT_DIVISIONS) {
        options.push(
            <ListSubheader key={`${division.id}-header`} className="ls-weight-group">
                {division.label}
            </ListSubheader>,
        );
        for (const weight of division.weights) {
            options.push(
                <MenuItem key={weightKey(division.id, weight)} value={weightKey(division.id, weight)}>
                    {weight}
                </MenuItem>,
            );
        }
    }

    return (
        <TextField
            select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            // Closed, the field shows only the number: who wrestled says whose ladder it is.
            SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 420 } } } }}
            {...fieldProps}
        >
            {options}
        </TextField>
    );
};

export default WeightSelect;
