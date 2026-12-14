import React, { useState, useEffect } from 'react';
import { getCareerStats } from '../../services/statisticsService';
import { getIndividualMatches, getRegularSeasonMatches } from '../../services/matchService';
import { getTeamMatches } from '../../services/teamMatchService';
import { getEvents } from '../../services/widgetService';
import { seasonStartYear } from '../calendar';
import { seasonBoards } from '../leaderboards';
import Home from './Home';

const HomeContainer = () => {
    const [bestRecords, setBestRecords] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [boards, setBoards] = useState(null);
    const [boardsLoading, setBoardsLoading] = useState(true);
    const [season] = useState(() => seasonStartYear());
    // Career stats name seasons '2026-2027'. Shares the calendar's season, so
    // the leaderboards reset on their own when it rolls over in August.
    const seasonLabel = `${season}-${season + 1}`;
    const [events, setEvents] = useState([]);
    const [eventsLoading, setEventsLoading] = useState(true);
    const [eventsError, setEventsError] = useState(false);

    // Best Records All Time comes from career stats.
    const getCareerBoard = async () => {
        try {
            setIsLoading(true);
            const response = await getCareerStats();
            const careerData = (response?.data || []).filter((record) => record.season === 'Career');
            const sortedByCareerWins = careerData
                .sort((a, b) => parseInt(b.wins) - parseInt(a.wins))
                .slice(0, 5);
            setBestRecords(sortedByCareerWins);
        } catch (error) {
            console.error('Error fetching career records:', error);
            setBestRecords([]);
        } finally {
            setIsLoading(false);
        }
    };

    // The season boards need the bouts themselves: career stats don't split
    // boys from girls or varsity from JV (see leaderboards.js).
    const getSeasonBoards = async (currentSeason) => {
        try {
            setBoardsLoading(true);
            const [duals, tournaments, teamMatches] = await Promise.all([
                getRegularSeasonMatches(),
                getIndividualMatches(),
                getTeamMatches(),
            ]);
            setBoards(
                seasonBoards({
                    regularSeason: duals?.data || [],
                    individual: tournaments?.data || [],
                    teamMatches: teamMatches?.data || [],
                    season: currentSeason,
                }),
            );
        } catch (error) {
            console.error('Error fetching season leaderboards:', error);
            setBoards(null);
        } finally {
            setBoardsLoading(false);
        }
    };

    useEffect(() => {
        getCareerBoard();
        getSeasonBoards(seasonLabel);
    }, [seasonLabel]);

    useEffect(() => {
        const getCalendarEvents = async () => {
            try {
                const response = await getEvents(season);
                setEvents(response?.data || []);
            } catch (error) {
                console.error('Error fetching calendar events:', error);
                setEventsError(true);
            } finally {
                setEventsLoading(false);
            }
        };
        getCalendarEvents();
    }, [season]);

    return (
        <Home
            bestRecords={bestRecords}
            isLoading={isLoading}
            boards={boards}
            boardsLoading={boardsLoading}
            seasonLabel={seasonLabel}
            events={events}
            season={season}
            eventsLoading={eventsLoading}
            eventsError={eventsError}
        />
    );
};

export default HomeContainer;
