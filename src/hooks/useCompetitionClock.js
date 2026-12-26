import { useCallback, useEffect, useRef, useState } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../lib/firebase';

const readClock = httpsCallable(functions, 'getCompetitionClock', { timeout: 8000 });
const USE_CLOUD_FUNCTIONS = import.meta.env.VITE_ENABLE_CLOUD_FUNCTIONS === 'true';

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
        if (!anchor) return Date.now();
        const monotonicElapsed = performance.now() - anchor.monotonicMs;
        const wallElapsed = Date.now() - anchor.wallMs;
        // If monotonic clock froze (e.g. tab/device sleep), fall back to offset-corrected wall clock
        if (Math.abs(wallElapsed - monotonicElapsed) > 1500) {
            return Date.now() + anchor.offsetMs;
        }
        return anchor.serverTimeMs + monotonicElapsed;
    }, []);

    const syncRef = useRef(async () => {});

    useEffect(() => {
        if (!competitionId) return;

        // Firebase Free (Spark) plan mode: do NOT call undeployed Cloud Functions (avoids CORS/404 errors).
        // Set VITE_ENABLE_CLOUD_FUNCTIONS=true after deploying Cloud Functions on Blaze plan.
        if (!USE_CLOUD_FUNCTIONS) {
            const wallNow = Date.now();
            sample.current = {
                serverTimeMs: wallNow,
                monotonicMs: performance.now(),
                wallMs: wallNow,
                offsetMs: 0,
            };
            setReady(true);
            setDiagnostics({
                offsetMs: 0,
                latencyMs: 0,
                lastSyncAt: new Date(wallNow).toISOString(),
                driftMs: 0,
                syncError: null,
            });
            return undefined;
        }

        let disposed = false;
        let pending = false;

        const syncRefLocal = { retryTimer: null, retryCount: 0 };

        const sync = async () => {
            if (disposed || pending || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
            if (syncRefLocal.retryTimer) {
                clearTimeout(syncRefLocal.retryTimer);
                syncRefLocal.retryTimer = null;
            }
            pending = true;
            const before = performance.now();
            const wallBefore = Date.now();
            try {
                const { data } = await readClock();
                const after = performance.now();
                const wallAfter = Date.now();
                if (disposed || !Number.isFinite(data?.serverTimeMs)) return;

                syncRefLocal.retryCount = 0;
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
                    setDiagnostics(prev => ({ ...prev, syncError: message }));
                    // Controlled retry with exponential backoff (2s, 4s, 8s, 16s, max 30s; cap at 5 retries)
                    if (syncRefLocal.retryCount < 5 && (typeof navigator === 'undefined' || navigator.onLine)) {
                        const delayMs = Math.min(30_000, 2000 * (2 ** syncRefLocal.retryCount));
                        syncRefLocal.retryCount += 1;
                        syncRefLocal.retryTimer = setTimeout(() => {
                            syncRefLocal.retryTimer = null;
                            void sync();
                        }, delayMs);
                    }
                }
            } finally {
                pending = false;
            }
        };

        syncRef.current = () => {
            syncRefLocal.retryCount = 0;
            return sync();
        };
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
            if (syncRefLocal.retryTimer) {
                clearTimeout(syncRefLocal.retryTimer);
                syncRefLocal.retryTimer = null;
            }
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
