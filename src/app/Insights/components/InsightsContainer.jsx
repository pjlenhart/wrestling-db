import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { seasonStartYear } from '../../Home/calendar';
import { loadInsightsData, loadSheetList } from '../insightsData';
import { seasonInsights } from '../insights';
import Insights, { TABS } from './Insights';

/** How often the page checks for newly recorded sheets while it's open. */
const CHECK_EVERY_MS = 60 * 1000;

const InsightsContainer = () => {
    const history = useHistory();
    const { search } = useLocation();
    const [season] = useState(() => {
        const start = seasonStartYear();
        return `${start}-${start + 1}`;
    });
    const [raw, setRaw] = useState(null);
    const [error, setError] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [updatedAt, setUpdatedAt] = useState(null);
    const [notice, setNotice] = useState(null);
    const signature = useRef(null);
    const busy = useRef(false);

    const tab = useMemo(() => {
        const t = new URLSearchParams(search).get('tab');
        return TABS.some((x) => x.id === t) ? t : 'summary';
    }, [search]);

    const setTab = (next) => {
        const params = new URLSearchParams(search);
        if (next === 'summary') params.delete('tab');
        else params.set('tab', next);
        const qs = params.toString();
        history.replace({ search: qs ? `?${qs}` : '' });
    };

    const load = useCallback(
        async (background = false) => {
            if (busy.current) return;
            busy.current = true;
            if (background) setRefreshing(true);
            try {
                const next = await loadInsightsData(season);
                const changed = signature.current !== null && signature.current !== next.signature;
                signature.current = next.signature;
                setRaw(next);
                setError(null);
                setUpdatedAt(new Date());
                if (changed) setNotice('New results are in, and the numbers below are updated.');
            } catch (e) {
                console.error('Error loading insights:', e);
                if (!background) setError('The numbers could not be loaded. Please try again in a minute.');
            } finally {
                busy.current = false;
                setRefreshing(false);
            }
        },
        [season],
    );

    // Watch the scoresheet list, which is small, and reload everything only
    // when a sheet has been submitted, recorded or removed.
    const check = useCallback(async () => {
        if (busy.current || document.visibilityState !== 'visible') return;
        try {
            const { signature: now } = await loadSheetList();
            if (signature.current !== null && now !== signature.current) load(true);
            else setUpdatedAt(new Date());
        } catch (e) {
            // A missed check is fine; the next one will catch up.
        }
    }, [load]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        const timer = setInterval(check, CHECK_EVERY_MS);
        const onVisible = () => {
            if (document.visibilityState === 'visible') check();
        };
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [check]);

    const data = useMemo(() => (raw ? seasonInsights({ ...raw, season }) : null), [raw, season]);

    return (
        <Insights
            season={season}
            data={data}
            error={error}
            tab={tab}
            onTab={setTab}
            updatedAt={updatedAt}
            refreshing={refreshing}
            onRefresh={() => load(true)}
            notice={notice}
            onDismissNotice={() => setNotice(null)}
        />
    );
};

export default InsightsContainer;
