import React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import '../styles/homeStyles.css';
import Leaderboard from './Leaderboard';
import EventCalendar from './EventCalendar';
import beast from '../images/beast_otw-big.png';
// Icons
import SportsKabaddiIcon from '@mui/icons-material/SportsKabaddi';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SearchIcon from '@mui/icons-material/Search';
import GroupsIcon from '@mui/icons-material/Groups';
import PlaylistPlayIcon from '@mui/icons-material/PlaylistPlay';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import InsightsIcon from '@mui/icons-material/Insights';
import AssignmentIcon from '@mui/icons-material/Assignment';
import SchoolIcon from '@mui/icons-material/School';
import InstagramIcon from '@mui/icons-material/Instagram';

const pinRows = (wrestlers = []) =>
    wrestlers.map((w) => ({
        key: w.id,
        name: w.name,
        detail: `${w.wins}W - ${w.losses}L`,
        value: w.pins,
        label: 'PINS',
    }));

const winPct = (w) => `${Math.round((100 * w.wins) / (w.wins + w.losses || 1))}%`;
// Bonus % is the share of wins that earned bonus points: pins, tech falls
// and majors.
const bonusPct = (w) => `${Math.round((100 * (w.pins + w.techFalls + w.majors)) / (w.wins || 1))}%`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// How the wins came, for the feature board's smaller figures.
const careerStats = (w) => [
    { label: 'Win %', value: winPct(w) },
    { label: 'Pins', value: w.pins },
    { label: 'Tech Falls', value: w.techFalls },
    { label: 'Majors', value: w.majors },
    { label: 'Bonus %', value: bonusPct(w) },
    { label: 'Team Pts', value: w.teamPoints },
];

// The feature board: career record, plus how the wins came and the seasons
// the career spans ('4 seasons · 2023–now' for a wrestler still on the team).
const careerRow = (w) => ({
    key: w.id,
    name: w.name,
    tag: w.active ? 'Active' : null,
    detail: w.seasons
        ? `${plural(w.seasons, 'season')} · ${w.firstYear}–${w.active ? 'now' : w.lastYear}`
        : null,
    stats: careerStats(w),
    value: `${w.wins}-${w.losses}`,
    label: 'RECORD',
});

// A career from before the database (leaderboards.js PAST_CAREERS) has only
// its win total: the big number is wins, and every other figure is a dash so
// the columns still line up.
const pastCareerRow = (w, index) => ({
    key: w.id,
    name: w.name,
    tag: index === 0 ? 'School Record' : null,
    detail: `${w.era} · only the win total was kept`,
    stats: careerStats(w).map(({ label }) => ({ label, value: '—' })),
    value: w.wins,
    label: 'WINS',
});

const careerRows = (wrestlers = []) =>
    wrestlers.map((w, index) => (w.past ? pastCareerRow(w, index) : careerRow(w)));

// Tech % is the share of wins that came by tech fall.
const techFallRows = (wrestlers = []) =>
    wrestlers.map((w) => ({
        key: w.id,
        name: w.name,
        stats: [
            { label: 'Record', value: `${w.wins}-${w.losses}` },
            { label: 'Tech %', value: `${Math.round((100 * w.techFalls) / w.wins)}%` },
        ],
        value: w.techFalls,
        label: 'TECH FALLS',
    }));

const recordRows = (wrestlers = []) =>
    wrestlers.map((w) => ({
        key: w.id,
        name: w.name,
        // Non-breaking spaces: a narrow board wraps at the dot, never
        // between a figure and its word.
        detail: `${winPct(w)}\u00a0wins · ${bonusPct(w)}\u00a0bonus`,
        value: `${w.wins}-${w.losses}`,
        label: 'RECORD',
    }));

const Home = ({
    careerLeaders,
    isLoading,
    boards,
    boardsLoading,
    seasonLabel,
    events,
    season,
    eventsLoading,
    eventsError,
}) => {
    const quickLinks = [
        {
            title: 'Dual Meets',
            description: 'View all dual meet results and scores',
            icon: <SportsKabaddiIcon />,
            link: '/matches',
        },
        {
            title: 'Insights',
            description: 'What the data says this season, live',
            icon: <InsightsIcon />,
            link: '/insights',
        },
        {
            title: 'Seasons',
            description: 'Browse historical season data',
            icon: <CalendarMonthIcon />,
            link: '/seasons',
        },
        {
            title: 'Records',
            description: 'Career stats and records by wrestler',
            icon: <EmojiEventsIcon />,
            link: '/records',
        },
        {
            title: 'Move Search',
            description: 'Search wrestling techniques and tutorials',
            icon: <SearchIcon />,
            link: '/moveSearch',
        },
        {
            title: 'Wrestlers',
            description: 'View individual wrestler profiles',
            icon: <GroupsIcon />,
            link: '/wrestlers',
        },
        {
            title: 'Match Playlists',
            description: 'Browse curated match collections',
            icon: <PlaylistPlayIcon />,
            link: '/matchPlaylists',
        },
        {
            title: 'Scoresheets',
            description: 'Every scored dual and tournament bout',
            icon: <AssignmentIcon />,
            link: '/scoresheet',
        },
        {
            title: 'School Directory',
            description: 'MPSSAA regions and divisions',
            icon: <SchoolIcon />,
            link: '/schools',
        },
    ];

    return (
        <Box className="home-page">
            {/* Hero Section */}
            <Box className="hero-section">
                <Container maxWidth="lg">
                    <Box className="hero-content">
                        <Box className="hero-text">
                            <Typography
                                variant="h2"
                                component="h1"
                                className="hero-title"
                            >
                                Towson Wrestling DB
                            </Typography>
                            <Typography
                                variant="h5"
                                component="p"
                                className="hero-subtitle"
                            >
                                Your source for wrestling data, stats, and
                                insights
                            </Typography>
                            <Typography
                                variant="body1"
                                className="hero-description"
                            >
                                Explore years of Towson Wrestling history.
                                Access match results, wrestler profiles, career
                                statistics, and video tutorials all in one
                                place.
                            </Typography>
                        </Box>
                        <Box className="hero-image-container">
                            <img
                                src={beast}
                                alt="Beast of the Week"
                                className="hero-beast-image"
                            />
                        </Box>
                    </Box>
                </Container>
            </Box>

            {/* Main Content */}
            <Container maxWidth="lg" className="home-main-content">
                {/* The feature board: best career records of all time. */}
                <Grid container spacing={3} className="stats-row">
                    <Grid item xs={12}>
                        <Leaderboard
                            title="Best Records All Time"
                            subtitle="Career records · most wins"
                            rows={careerRows(careerLeaders)}
                            isLoading={isLoading}
                            emptyText="No career record data available yet."
                            wide
                            feature
                        />
                    </Grid>
                </Grid>

                {/* This season's pin leaders, by team. */}
                <Grid container spacing={3} className="stats-row">
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="Varsity Boys Pin Leaders"
                            subtitle={`${seasonLabel} Season`}
                            rows={pinRows(boards?.varsityPins)}
                            isLoading={boardsLoading}
                            emptyText="No varsity boys' pins recorded this season yet."
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="JV Pin Leaders"
                            subtitle={`${seasonLabel} Season`}
                            rows={pinRows(boards?.jvPins)}
                            isLoading={boardsLoading}
                            emptyText="No JV pins recorded this season yet."
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="Girls Pin Leaders"
                            subtitle={`${seasonLabel} Season`}
                            rows={pinRows(boards?.girlsPins)}
                            isLoading={boardsLoading}
                            emptyText="No girls' pins recorded this season yet."
                        />
                    </Grid>
                </Grid>

                {/* This season's best records, by team. Ranked on wins and
                    winning percentage together (leaderboards.js), so 11-1
                    sits above 2-0. */}
                <Grid container spacing={3} className="stats-row">
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="Varsity Boys Best Records"
                            subtitle={`${seasonLabel} Season`}
                            rows={recordRows(boards?.varsityRecords)}
                            isLoading={boardsLoading}
                            emptyText="No varsity boys' bouts recorded this season yet."
                            wide
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="JV Best Records"
                            subtitle={`${seasonLabel} Season`}
                            rows={recordRows(boards?.jvRecords)}
                            isLoading={boardsLoading}
                            emptyText="No JV bouts recorded this season yet."
                            wide
                        />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="Girls Best Records"
                            subtitle={`${seasonLabel} Season`}
                            rows={recordRows(boards?.girlsRecords)}
                            isLoading={boardsLoading}
                            emptyText="No girls' bouts recorded this season yet."
                            wide
                        />
                    </Grid>
                </Grid>

                {/* This season's tech falls, every team together. */}
                <Grid container spacing={3} className="stats-row">
                    <Grid item xs={12}>
                        <Leaderboard
                            title="Nicolas Toung Tech Fall Leaderboard™"
                            subtitle={`${seasonLabel} Season`}
                            rows={techFallRows(boards?.techFalls)}
                            isLoading={boardsLoading}
                            emptyText="No tech falls recorded this season yet."
                            feature
                        />
                    </Grid>
                </Grid>

                {/* Instagram Banner */}
                <Box className="instagram-banner-container">
                    <Paper className="instagram-banner" elevation={0}>
                        <Link
                            href="https://www.instagram.com/towson_high_wrestling/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="instagram-banner-link"
                        >
                            <InstagramIcon className="instagram-banner-icon" />
                            <Box className="instagram-banner-info">
                                <Typography
                                    variant="h6"
                                    className="instagram-banner-handle"
                                >
                                    @towson_high_wrestling
                                </Typography>
                                <Typography
                                    variant="body2"
                                    className="instagram-banner-cta"
                                >
                                    Follow for updates, highlights & more
                                </Typography>
                            </Box>
                        </Link>
                    </Paper>
                </Box>

                {/* Season Calendar */}
                <EventCalendar
                    events={events}
                    season={season}
                    isLoading={eventsLoading}
                    hasError={eventsError}
                />

                {/* Quick Access Section */}
                <Box className="quick-access-section">
                    <Typography variant="h5" className="quick-access-title">
                        Explore the Database
                    </Typography>
                    <Typography
                        variant="body1"
                        className="quick-access-subtitle"
                    >
                        Quick access to all features
                    </Typography>
                    <Grid container spacing={3} className="quick-links-grid">
                        {quickLinks.map((item, index) => (
                            <Grid item xs={12} sm={6} md={4} key={index}>
                                <Link
                                    href={item.link}
                                    className="quick-link-anchor"
                                >
                                    <Paper
                                        className="quick-link-card"
                                        elevation={0}
                                    >
                                        <Box className="quick-link-icon">
                                            {item.icon}
                                        </Box>
                                        <Box className="quick-link-content">
                                            <Typography
                                                variant="h6"
                                                className="quick-link-title"
                                            >
                                                {item.title}
                                            </Typography>
                                            <Typography
                                                variant="body2"
                                                className="quick-link-description"
                                            >
                                                {item.description}
                                            </Typography>
                                        </Box>
                                        <ChevronRightIcon className="quick-link-arrow" />
                                    </Paper>
                                </Link>
                            </Grid>
                        ))}
                    </Grid>
                </Box>
            </Container>
        </Box>
    );
};

export default Home;
