import React, { useEffect, useMemo, useState } from 'react';
import { getTeamMatches } from '../../services/teamMatchService';
import { getPlaylists } from '../../services/playlistService';
import { matchDualPlaylists } from '../../common/video/dualPlaylists';
import Matches from './Matches';

const MatchContainer = () => {
    const [matches, setMatches] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [playlists, setPlaylists] = useState([]);

    const getAllTeamMatches = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const response = await getTeamMatches();
            const data = response?.data || [];
            setMatches(data);
        } catch (error) {
            console.error('Error fetching team matches:', error);
            setError('Failed to load team matches. Please try again later.');
            setMatches([]);
        } finally {
            setIsLoading(false);
        }
    };

    // The Match Playlists page's list, for each dual's film link. It loads beside
    // the duals and never holds them up; if it fails, the links fall back to the
    // ones reel-tools last wrote into matchVideos.json.
    const getAllPlaylists = async () => {
        try {
            const response = await getPlaylists();
            setPlaylists(Array.isArray(response?.data) ? response.data : []);
        } catch (error) {
            console.error('Error fetching match playlists:', error);
        }
    };

    useEffect(() => {
        getAllTeamMatches();
        getAllPlaylists();
    }, []);

    const seasons = [...new Set(matches.map((match) => match.season))];
    const seasonList = seasons.filter((season) => season !== 'N/A');
    const teamMatchList = useMemo(() => {
        const duals = matches.filter((match) => match.team_match_id !== 24);
        const playlistIds = matchDualPlaylists(playlists, duals);
        return duals.map((match) => ({ ...match, playlist_id: playlistIds[match.team_match_id] }));
    }, [matches, playlists]);
    return <Matches seasons={seasonList} teamMatchData={teamMatchList} isLoading={isLoading} error={error} />;
};

export default MatchContainer;
