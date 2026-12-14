import React from 'react';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import '../styles/homeStyles.css';
import BestRecords from './BestRecords';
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
import InstagramIcon from '@mui/icons-material/Instagram';

const pinRows = (wrestlers = []) =>
    wrestlers.map((w) => ({
        key: w.id,
        name: w.name,
        detail: `${w.wins}W - ${w.losses}L`,
        value: w.pins,
        label: 'PINS',
    }));

const recordRows = (wrestlers = []) =>
    wrestlers.map((w) => ({
        key: w.id,
        name: w.name,
        detail: `${Math.round((100 * w.wins) / (w.wins + w.losses))}% wins`,
        value: `${w.wins}-${w.losses}`,
        label: 'RECORD',
    }));

const Home = ({
    bestRecords,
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
            title: 'Team Matches',
            description: 'View all team match results and scores',
            icon: <SportsKabaddiIcon />,
            link: '/matches',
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
                {/* Leaderboards: all-time records and this season's pin leaders */}
                <Grid container spacing={3} className="stats-row">
                    <Grid item xs={12} md={4}>
                        <BestRecords bestRecords={bestRecords} isLoading={isLoading} />
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Leaderboard
                            title="Boys Pin Leaders"
                            subtitle={`${seasonLabel} Season`}
                            rows={pinRows(boards?.boysPins)}
                            isLoading={boardsLoading}
                            emptyText="No boys' pins recorded this season yet."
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
