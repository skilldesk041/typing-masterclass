import { useCallback, useEffect, useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../lib/firebase';

const readClock = httpsCallable(functions, 'getCompetitionClock', { timeout: 8000 });

export function useCompetitionClock(competitionId, status) {
    const sample = useRef(null);
    const [ready, setReady] = useState(false);
    const [diagnostics, setDiagnostics] = useState({
        offsetMs: null,
        latencyMs: null,
        lastSyncAt: null,
        driftMs: null,
        syncError: null,
    });

    const now = useCallback(() => {
        const anchor = sample.current;
        return anchor ? anchor.serverTimeMs + (performance.now() - anchor.monotonicMs) : NaN;
    }, []);

    const syncRef = useRef(async () => {});

    useEffect(() => {
        if (!competitionId) return;
        let disposed = false;
        let pending = false;

        const sync = async () => {
            if (disposed || pending || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
            pending = true;
            const before = performance.now();
            const wallBefore = Date.now();
            try {
                const { data } = await readClock();
                const after = performance.now();
                const wallAfter = Date.now();
                if (disposed || !Number.isFinite(data?.serverTimeMs)) return;

                const rttMs = Math.max(0, after - before);
                const estimatedServerNow = data.serverTimeMs + rttMs / 2;
                const previousEstimate = sample.current
                    ? sample.current.serverTimeMs + (after - sample.current.monotonicMs)
                    : null;
                const driftMs = previousEstimate !== null ? Math.round(estimatedServerNow - previousEstimate) : 0;
                const wallMid = (wallBefore + wallAfter) / 2;
                const offsetMs = Math.round(estimatedServerNow - wallMid);

                sample.current = {
                    serverTimeMs: estimatedServerNow,
                    monotonicMs: after,
                };
                setReady(true);
                setDiagnostics({
                    offsetMs,
                    latencyMs: Math.round(rttMs),
                    lastSyncAt: new Date(estimatedServerNow).toISOString(),
                    driftMs,
                    syncError: null,
                });
            } catch (error) {
                if (!disposed) {
                    const message = error.code || error.message || 'sync_failed';
                    console.warn('Competition clock sync failed:', message);
                    setDiagnostics(prev => ({ ...prev, syncError: message }));
                }
            } finally {
                pending = false;
            }
        };

        syncRef.current = sync;
        const onVisible = () => {
            if (!document.hidden) void sync();
        };
        void sync();
        const interval = setInterval(onVisible, 60_000);
        window.addEventListener('online', sync);
        window.addEventListener('pageshow', sync);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            disposed = true;
            clearInterval(interval);
            window.removeEventListener('online', sync);
            window.removeEventListener('pageshow', sync);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [competitionId, status]);

    const resync = useCallback(() => syncRef.current(), []);

    return { now, ready, resync, diagnostics };
}
