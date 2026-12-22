/**
 * Server-Authoritative Competition Timer and Lifecycle Engine
 * Ensures admin closing/refreshing browser never halts or resets an ongoing competition.
 */

/**
 * Calculates remaining competition time anchored to server startedAt timestamp
 * @param {string|number|Date} startedAt - ISO string or timestamp of match start
 * @param {number} duration - Match duration in seconds
 * @param {number} [currentTime=Date.now()] - Current epoch time in ms
 * @returns {{ timeLeft: number, elapsed: number, isExpired: boolean, progressPercent: number }}
 */
export function toEpochMilliseconds(timestamp) {
    if (timestamp && typeof timestamp.toMillis === 'function') return timestamp.toMillis();
    if (timestamp && typeof timestamp.toDate === 'function') return timestamp.toDate().getTime();
    if (timestamp instanceof Date) return timestamp.getTime();
    if (typeof timestamp === 'number') return timestamp;
    return new Date(timestamp).getTime();
}

export function calculateCountdownRemaining(startedAt, durationSeconds, currentTime = Date.now()) {
    const startedAtMs = toEpochMilliseconds(startedAt);
    const totalSeconds = Number(durationSeconds);
    if (!Number.isFinite(startedAtMs) || !Number.isFinite(totalSeconds) || totalSeconds <= 0) return 0;
    return Math.max(0, totalSeconds - Math.floor(Math.max(0, currentTime - startedAtMs) / 1000));
}

export function calculateAuthoritativeTimer(startedAt, duration = 60, currentTime = Date.now()) {
    if (!startedAt) {
        return {
            timeLeft: Number(duration) || 60,
            elapsed: 0,
            isExpired: false,
            progressPercent: 0,
        };
    }

    const startedAtMs = toEpochMilliseconds(startedAt);
    if (!Number.isFinite(startedAtMs)) {
        return {
            timeLeft: Number(duration) || 60,
            elapsed: 0,
            isExpired: false,
            progressPercent: 0,
        };
    }

    const parsedDuration = Number(duration);
    const totalDurationSec = Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : 60;
    const elapsedMs = Math.max(0, currentTime - startedAtMs);
    const elapsedSec = Math.floor(elapsedMs / 1000);
    const remainingSec = Math.max(0, totalDurationSec - elapsedSec);
    const isExpired = remainingSec <= 0;
    const progressPercent = Math.min(100, Math.round((elapsedSec / totalDurationSec) * 100));

    return {
        timeLeft: remainingSec,
        elapsed: elapsedSec,
        isExpired,
        progressPercent,
    };
}

/**
 * Determines whether a participant's telemetry is stale (>15 seconds since last heartbeat)
 */
export function isParticipantStale(updatedAt, thresholdMs = 15000, currentTime = Date.now()) {
    if (!updatedAt) return true;
    const updatedMs = toEpochMilliseconds(updatedAt);
    if (!Number.isFinite(updatedMs)) return true;
    return (currentTime - updatedMs) > thresholdMs;
}
