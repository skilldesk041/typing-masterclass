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
        if (!anchor) return NaN;
        const monotonicElapsed = performance.now() - anchor.monotonicMs;
        const wallElapsed = Date.now() - anchor.wallMs;
        // If monotonic clock froze (e.g. tab/device sleep), fall back to offset-corrected wall clock
        // so the student's timer never lags behind the authoritative server deadline.
        if (Math.abs(wallElapsed - monotonicElapsed) > 1500) {
            return Date.now() + anchor.offsetMs;
        }
        return anchor.serverTimeMs + monotonicElapsed;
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
                    wallMs: wallAfter,
                    offsetMs,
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
                    // Graceful fallback so users are never stuck on "Synchronizing clock..." if the
                    // callable function is unreachable/blocked by CORS before deployment.
                    if (!sample.current) {
                        const fallbackNow = Date.now();
                        sample.current = {
                            serverTimeMs: fallbackNow,
                            monotonicMs: performance.now(),
                            wallMs: fallbackNow,
                            offsetMs: 0,
                            isFallback: true,
                        };
                        setReady(true);
                    }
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
        const syncIntervalMs = (status === 'active' || status === 'countdown') ? 15_000 : 60_000;
        void sync();
        const interval = setInterval(onVisible, syncIntervalMs);
        window.addEventListener('focus', sync);
        window.addEventListener('online', sync);
        window.addEventListener('pageshow', sync);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            disposed = true;
            clearInterval(interval);
            window.removeEventListener('focus', sync);
            window.removeEventListener('online', sync);
            window.removeEventListener('pageshow', sync);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [competitionId, status]);

    const resync = useCallback(() => syncRef.current(), []);

    return { now, ready, resync, diagnostics };
}
