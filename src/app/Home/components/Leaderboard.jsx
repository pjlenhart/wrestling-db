import React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { BOARD_SIZE } from '../leaderboards';

/**
 * One Home page leaderboard: a title, a subtitle and up to five ranked rows.
 *
 * Each row is { key, name, detail, value, label }: the wrestler, a line under
 * the name, and the big number on the right with its caption. The full-width
 * boards add { tag, stats }: a short marker after the name ('Active') and
 * smaller figures, each { label, value }, between the name and the big number.
 */
const Leaderboard = ({ title, subtitle, rows, isLoading, emptyText, wide = false, feature = false }) => {
    // Rank tiers drive the medal accent in CSS (.rank-1/2/3); ranks 4+ stay neutral
    // so the podium reads at a glance without three competing row colors.
    const getRankClass = (index) => (index < 3 ? ` rank-${index + 1}` : '');

    const heading = (
        <>
            <Typography variant="h5" className="top-pinners-title">
                <EmojiEventsIcon className="top-pinners-title-icon" />
                {title}
            </Typography>
            <Typography variant="body2" className="top-pinners-subtitle">
                {subtitle}
            </Typography>
        </>
    );

    const containerClass = `top-pinners-container${feature ? ' feature' : ''}`;

    if (isLoading) {
        return (
            <Box className={containerClass}>
                {heading}
                <Box className="top-pinners-list">
                    {[...Array(BOARD_SIZE)].map((_, index) => (
                        <Paper key={index} className="top-pinner-card" elevation={0}>
                            <Skeleton variant="circular" width={28} height={28} />
                            <Box className="top-pinner-info">
                                <Skeleton variant="text" width={120} height={24} />
                                <Skeleton variant="text" width={80} height={18} />
                            </Box>
                            <Skeleton variant="rounded" width={50} height={36} />
                        </Paper>
                    ))}
                </Box>
            </Box>
        );
    }

    if (!rows || rows.length === 0) {
        return (
            <Box className={containerClass}>
                {heading}
                <Paper className="top-pinners-empty" elevation={0}>
                    <Typography variant="body1" color="text.secondary">
                        {emptyText}
                    </Typography>
                </Paper>
            </Box>
        );
    }

    return (
        <Box className={containerClass}>
            {heading}
            <Box className="top-pinners-list">
                {rows.map((row, index) => (
                    <Paper key={row.key} className={`top-pinner-card${getRankClass(index)}`} elevation={0}>
                        <Box className="top-pinner-rank">
                            <Typography variant="body1" className="top-pinner-rank-text">
                                {index + 1}
                            </Typography>
                        </Box>
                        <Box className="top-pinner-info">
                            <Typography variant="body1" className="top-pinner-name">
                                {row.name}
                                {row.tag && <span className="top-pinner-tag">{row.tag}</span>}
                            </Typography>
                            {row.detail && (
                                <Typography variant="body2" className="top-pinner-record">
                                    {row.detail}
                                </Typography>
                            )}
                        </Box>
                        {row.stats && (
                            <Box className="top-pinner-stats">
                                {row.stats.map((stat) => (
                                    <Box key={stat.label} className="top-pinner-stat">
                                        <Typography variant="body1" className="top-pinner-stat-value">
                                            {stat.value}
                                        </Typography>
                                        <Typography variant="caption" className="top-pinner-pins-label">
                                            {stat.label}
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>
                        )}
                        <Box className={`top-pinner-pins${wide ? ' wide' : ''}`}>
                            <Typography variant="h5" className="top-pinner-pins-count">
                                {row.value}
                            </Typography>
                            <Typography variant="caption" className="top-pinner-pins-label">
                                {row.label}
                            </Typography>
                        </Box>
                    </Paper>
                ))}
            </Box>
        </Box>
    );
};

export default Leaderboard;
