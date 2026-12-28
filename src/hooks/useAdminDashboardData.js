import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export const DATE_PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
  { id: 'month', label: 'This Month' },
  { id: '90d', label: 'Last 90 Days' },
  { id: 'custom', label: 'Custom Range' },
];

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function getDateBounds(preset, customStart, customEnd) {
  const now = new Date();
  const end = endOfDay(now);
  let start = startOfDay(now);

  if (preset === 'today') {
    start = startOfDay(now);
  } else if (preset === '7d') {
    start = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
  } else if (preset === '30d') {
    start = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29));
  } else if (preset === 'month') {
    start = startOfDay(new Date(now.getFullYear(), now.getMonth(), 1));
  } else if (preset === '90d') {
    start = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 89));
  } else if (preset === 'custom' && customStart && customEnd) {
    const cs = new Date(`${customStart}T00:00:00`);
    const ce = new Date(`${customEnd}T23:59:59.999`);
    if (Number.isFinite(cs.getTime()) && Number.isFinite(ce.getTime()) && cs <= ce) {
      start = cs;
      const customSpan = Math.max(ce.getTime() - cs.getTime() + 1, 86400000);
      return {
        start: cs,
        end: ce,
        prevStart: new Date(cs.getTime() - customSpan),
        prevEnd: new Date(cs.getTime() - 1),
      };
    }
  }

  const spanMs = Math.max(end.getTime() - start.getTime() + 1, 86400000);
  const prevEnd = new Date(start.getTime() - 1);
  const prevStart = new Date(start.getTime() - spanMs);
  return { start, end, prevStart, prevEnd };
}

function parseTimestamp(value) {
  if (!value) return null;
  if (typeof value?.toDate === 'function') {
    const d = value.toDate();
    return Number.isFinite(d.getTime()) ? d : null;
  }
  if (typeof value?.seconds === 'number') {
    return new Date(value.seconds * 1000);
  }
  const d = new Date(value);
  return Number.isFinite(d.getTime()) ? d : null;
}

function calcGrowthPct(current, previous) {
  if (typeof current !== 'number' || typeof previous !== 'number') return null;
  if (previous <= 0) return null;
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

function formatDayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortLabel(date) {
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function isUpcomingEvent(ev, now) {
  const status = (ev.status || '').toLowerCase();
  if (['cancelled', 'archived', 'completed'].includes(status)) return false;
  if (['scheduled', 'published', 'registration_open', 'registration_closed', 'live'].includes(status)) {
    return true;
  }
  const evDate = parseTimestamp(ev.eventDate);
  return Boolean(evDate && evDate >= startOfDay(now));
}

export function useAdminDashboardData(instituteId, options = {}) {
  const {
    datePreset = '7d',
    customStart = '',
    customEnd = '',
    includeHeavyData = true,
  } = options;

  const [competitions, setCompetitions] = useState([]);
  const [playgroundRound, setPlaygroundRound] = useState(null);
  const [students, setStudents] = useState([]);
  const [batches, setBatches] = useState([]);
  const [events, setEvents] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [eventEnrollments, setEventEnrollments] = useState([]);
  const [history, setHistory] = useState([]);
  const [sessionLogs, setSessionLogs] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [winners, setWinners] = useState([]);
  const [payments, setPayments] = useState([]);
  const [playgroundParticipants, setPlaygroundParticipants] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const [health, setHealth] = useState({
    backendOk: null,
    dbOk: null,
    latencyMs: null,
    lastCheckedAt: null,
    checking: false,
    error: null,
  });

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // Safe limited Firestore read helper
  const safeGet = useCallback(async (qRef) => {
    try {
      const snap = await getDocs(qRef);
      return { docs: snap.docs.map(d => ({ id: d.id, ...d.data() })), error: null };
    } catch (err) {
      return { docs: [], error: err };
    }
  }, []);

  const checkHealth = useCallback(async () => {
    if (!mountedRef.current) return;
    setHealth(prev => ({ ...prev, checking: true, error: null }));
    const started = performance.now();
    try {
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      const backendOk = Boolean(online && auth.currentUser);
      await getDoc(doc(db, 'settings', 'playground'));
      const latencyMs = Math.max(1, Math.round(performance.now() - started));
      if (!mountedRef.current) return;
      setHealth({
        backendOk,
        dbOk: true,
        latencyMs,
        lastCheckedAt: new Date().toISOString(),
        checking: false,
        error: null,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setHealth({
        backendOk: Boolean(typeof navigator !== 'undefined' ? navigator.onLine : true),
        dbOk: false,
        latencyMs: null,
        lastCheckedAt: new Date().toISOString(),
        checking: false,
        error: err?.code || err?.message || 'Connection check failed',
      });
    }
  }, []);

  const fetchSnapshotData = useCallback(async (isRefresh = false) => {
    if (!instituteId) {
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    setPermissionDenied(false);

    try {
      const requests = [
        safeGet(query(collection(db, 'students'), where('instituteId', '==', instituteId), limit(500))),
        safeGet(query(collection(db, 'batches'), where('instituteId', '==', instituteId), limit(200))),
        safeGet(query(collection(db, 'events'), where('instituteId', '==', instituteId), limit(200))),
        safeGet(query(collection(db, 'enrollments'), where('instituteId', '==', instituteId), limit(300))),
        safeGet(query(collection(db, 'event_enrollments'), where('instituteId', '==', instituteId), limit(300))),
      ];

      if (includeHeavyData) {
        requests.push(
          safeGet(query(collection(db, 'competition_history'), where('instituteId', '==', instituteId), limit(250))),
          safeGet(query(collection(db, 'session_logs'), where('instituteId', '==', instituteId), limit(400))),
          safeGet(query(collection(db, 'adminLogs'), where('instituteId', '==', instituteId), limit(150))),
          safeGet(query(collection(db, 'winners'), where('instituteId', '==', instituteId), limit(200))),
          safeGet(query(collection(db, 'institutes', instituteId, 'payments'), limit(200))),
          safeGet(query(collection(db, 'playground_participants'), limit(200))),
        );
      }

      const results = await Promise.all(requests);
      if (!mountedRef.current) return;

      const permErr = results.find(r => r.error?.code === 'permission-denied');
      if (permErr && results.every(r => r.docs.length === 0 && r.error)) {
        setPermissionDenied(true);
        setError('You do not have permission to read institute dashboard records.');
      }

      setStudents(results[0].docs);
      setBatches(results[1].docs);
      setEvents(results[2].docs);
      setEnrollments(results[3].docs);
      setEventEnrollments(results[4].docs);

      if (includeHeavyData) {
        setHistory(results[5].docs);
        setSessionLogs(results[6].docs);
        setAdminLogs(
          [...results[7].docs].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
        );
        setWinners(results[8].docs);
        setPayments(results[9].docs);
        setPlaygroundParticipants(results[10].docs);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      if (err?.code === 'permission-denied') setPermissionDenied(true);
      setError(err?.message || 'Failed to load dashboard data.');
    } finally {
      if (mountedRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [instituteId, includeHeavyData, safeGet]);

  // Real-time listeners strictly for live-critical data
  useEffect(() => {
    if (!instituteId) return undefined;

    const compQ = query(collection(db, 'competitions'), where('instituteId', '==', instituteId), limit(200));
    const unsubComp = onSnapshot(compQ, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setCompetitions(list);
    }, (err) => {
      if (err?.code === 'permission-denied') setPermissionDenied(true);
    });

    const unsubPlayground = onSnapshot(doc(db, 'settings', 'playground'), (snap) => {
      setPlaygroundRound(snap.exists() ? snap.data() : null);
    }, () => {});

    return () => {
      unsubComp();
      unsubPlayground();
    };
  }, [instituteId]);

  useEffect(() => {
    fetchSnapshotData(false);
    if (includeHeavyData) checkHealth();
  }, [fetchSnapshotData, includeHeavyData, checkHealth]);

  const bounds = useMemo(
    () => getDateBounds(datePreset, customStart, customEnd),
    [datePreset, customStart, customEnd]
  );

  // Compute all real metrics from fetched records (no fake numbers)
  const metrics = useMemo(() => {
    const now = new Date();
    const { start, end, prevStart, prevEnd } = bounds;
    const inPeriod = (d) => d && d >= start && d <= end;
    const inPrev = (d) => d && d >= prevStart && d <= prevEnd;

    // Eligible students (exclude deleted/disabled)
    const eligibleStudents = students.filter(s => {
      const st = (s.status || 'active').toLowerCase();
      return !['deleted', 'archived'].includes(st);
    });

    const studentsInPeriod = eligibleStudents.filter(s => inPeriod(parseTimestamp(s.createdAt))).length;
    const studentsInPrev = eligibleStudents.filter(s => inPrev(parseTimestamp(s.createdAt))).length;

    const compsInPeriod = competitions.filter(c => inPeriod(parseTimestamp(c.createdAt))).length;
    const compsInPrev = competitions.filter(c => inPrev(parseTimestamp(c.createdAt))).length;

    const activeCompetitions = competitions.filter(c => (c.status || '').toLowerCase() === 'active');
    const playgroundLive = playgroundRound?.status === 'active';
    const liveActiveCount = activeCompetitions.length + (playgroundLive ? 1 : 0);

    const scheduledEvents = events.filter(e => isUpcomingEvent(e, now));
    const eventsInPeriod = events.filter(e => inPeriod(parseTimestamp(e.createdAt || e.eventDate))).length;
    const eventsInPrev = events.filter(e => inPrev(parseTimestamp(e.createdAt || e.eventDate))).length;

    // Build daily buckets for chart
    const dayKeys = [];
    const cursor = startOfDay(start);
    const maxDay = startOfDay(end);
    let safety = 0;
    while (cursor <= maxDay && safety < 120) {
      dayKeys.push({ key: formatDayKey(cursor), label: formatShortLabel(cursor) });
      cursor.setDate(cursor.getDate() + 1);
      safety++;
    }

    const bucketMap = {};
    dayKeys.forEach(d => {
      bucketMap[d.key] = { label: d.label, practice: 0, matches: 0, enrollments: 0 };
    });

    // Real session & performance aggregation
    const validSessionWpm = [];
    const validSessionAcc = [];
    const prevSessionWpm = [];
    const prevSessionAcc = [];
    const activeStudentIds = new Set();
    const todayKey = formatDayKey(now);
    const activeTodayIds = new Set();

    let practiceCountPeriod = 0;
    let practiceCountPrev = 0;

    sessionLogs.forEach(log => {
      const dt = parseTimestamp(log.completedAt || log.loginAt || log.createdAt);
      if (!dt) return;
      const dayKey = formatDayKey(dt);
      if (dayKey === todayKey && log.studentId) activeTodayIds.add(log.studentId);

      if (inPeriod(dt)) {
        practiceCountPeriod++;
        if (log.studentId) activeStudentIds.add(log.studentId);
        if (bucketMap[dayKey]) bucketMap[dayKey].practice++;
        const w = Number(log.wpm);
        const a = Number(log.accuracy);
        if (Number.isFinite(w) && w > 0 && w <= 300) validSessionWpm.push(w);
        if (Number.isFinite(a) && a >= 0 && a <= 100) validSessionAcc.push(a);
      } else if (inPrev(dt)) {
        practiceCountPrev++;
        const w = Number(log.wpm);
        const a = Number(log.accuracy);
        if (Number.isFinite(w) && w > 0 && w <= 300) prevSessionWpm.push(w);
        if (Number.isFinite(a) && a >= 0 && a <= 100) prevSessionAcc.push(a);
      }
    });

    // Include competition history results for match counts & WPM/Accuracy if present
    history.forEach(h => {
      const dt = parseTimestamp(h.endedAt || h.createdAt);
      if (!dt) return;
      const dayKey = formatDayKey(dt);
      if (inPeriod(dt) && bucketMap[dayKey]) bucketMap[dayKey].matches++;
      if (Array.isArray(h.participants)) {
        h.participants.forEach(p => {
          const sid = p.studentId || p.id;
          if (dayKey === todayKey && sid) activeTodayIds.add(sid);
          if (inPeriod(dt)) {
            if (sid) activeStudentIds.add(sid);
            const w = Number(p.wpm);
            const a = Number(p.accuracy);
            if (Number.isFinite(w) && w > 0 && w <= 300) validSessionWpm.push(w);
            if (Number.isFinite(a) && a >= 0 && a <= 100) validSessionAcc.push(a);
          } else if (inPrev(dt)) {
            const w = Number(p.wpm);
            const a = Number(p.accuracy);
            if (Number.isFinite(w) && w > 0 && w <= 300) prevSessionWpm.push(w);
            if (Number.isFinite(a) && a >= 0 && a <= 100) prevSessionAcc.push(a);
          }
        });
      }
    });

    // Count competitions created/started in bucket if history didn't cover
    competitions.forEach(c => {
      const dt = parseTimestamp(c.startTime || c.createdAt);
      if (!dt || !inPeriod(dt)) return;
      const dayKey = formatDayKey(dt);
      if (bucketMap[dayKey] && bucketMap[dayKey].matches === 0) {
        bucketMap[dayKey].matches++;
      }
    });

    // Enrollments in chart (combine inquiry enrollments & event registrations)
    [...enrollments, ...eventEnrollments].forEach(enr => {
      const dt = parseTimestamp(enr.createdAt || enr.enrolledDate);
      if (!dt || !inPeriod(dt)) return;
      const dayKey = formatDayKey(dt);
      if (bucketMap[dayKey]) bucketMap[dayKey].enrollments++;
    });

    const avg = (arr) => (arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : null);
    const avgWpm = avg(validSessionWpm);
    const avgAcc = avg(validSessionAcc);
    const prevAvgWpm = avg(prevSessionWpm);
    const prevAvgAcc = avg(prevSessionAcc);

    const engagementPct = eligibleStudents.length > 0
      ? Math.min(100, Math.round((activeStudentIds.size / eligibleStudents.length) * 100))
      : null;

    // Pending enrollments for notifications
    const pendingEnrollments = enrollments.filter(
      e => (e.status || 'pending').toLowerCase() === 'pending'
    );

    // Finance totals (real records only)
    const enrollmentRevenue = eventEnrollments.reduce(
      (sum, e) => sum + (Number(e.amount) || Number(e.fee) || 0),
      0
    );
    const paymentRevenue = payments
      .filter(p => ['paid', 'success', 'captured'].includes((p.status || '').toLowerCase()))
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalRevenue = Math.max(enrollmentRevenue, paymentRevenue);
    const totalPrizesDistributed = winners.reduce(
      (sum, w) => sum + (Number(w.prize) || 0),
      0
    );

    const chartSeries = dayKeys.map(d => bucketMap[d.key]);

    return {
      studentCount: eligibleStudents.length,
      studentGrowth: calcGrowthPct(studentsInPeriod, studentsInPrev),
      competitionCount: competitions.length,
      competitionGrowth: calcGrowthPct(compsInPeriod, compsInPrev),
      liveActiveCount,
      playgroundLive,
      scheduledEventCount: scheduledEvents.length,
      eventGrowth: calcGrowthPct(eventsInPeriod, eventsInPrev),
      batchCount: batches.length,
      enrollmentCount: enrollments.length + eventEnrollments.length,
      pendingEnrollmentCount: pendingEnrollments.length,
      pendingEnrollments,
      activeCompetitions,
      scheduledEvents,
      playgroundSessionCount: playgroundParticipants.length,
      chartSeries,
      performance: {
        engagementPct,
        practiceSessions: practiceCountPeriod,
        practiceSessionsGrowth: calcGrowthPct(practiceCountPeriod, practiceCountPrev),
        avgAccuracy: avgAcc !== null ? Number(avgAcc.toFixed(1)) : null,
        avgAccuracyGrowth: prevAvgAcc !== null && avgAcc !== null ? Number((avgAcc - prevAvgAcc).toFixed(1)) : null,
        avgWpm: avgWpm !== null ? Number(avgWpm.toFixed(1)) : null,
        avgWpmGrowth: prevAvgWpm !== null && avgWpm !== null ? Number((avgWpm - prevAvgWpm).toFixed(1)) : null,
        activeStudents: activeStudentIds.size,
      },
      activeUsersToday: activeTodayIds.size,
      finance: {
        totalRevenue,
        totalPrizesDistributed,
        paymentCount: payments.length,
        winnerCount: winners.length,
      },
    };
  }, [
    bounds,
    students,
    competitions,
    playgroundRound,
    events,
    batches,
    enrollments,
    eventEnrollments,
    history,
    sessionLogs,
    winners,
    payments,
    playgroundParticipants,
  ]);

  // Build real Recent Activity items from adminLogs (fallback to recent real entity docs)
  const recentActivity = useMemo(() => {
    const items = adminLogs.slice(0, 8).map(log => ({
      id: log.id,
      type: log.action || log.category || 'activity',
      title: (log.action || 'Admin Action')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, c => c.toUpperCase()),
      description: log.metadata?.summary
        || log.metadata?.name
        || log.metadata?.title
        || log.metadata?.notes
        || (log.targetId ? `Target: ${log.targetId}` : `${log.category || 'System'} update`),
      actor: log.actorName || 'Administrator',
      timestamp: log.timestamp || null,
      to: log.targetType === 'student'
        ? '/admin/students'
        : log.targetType === 'batch'
          ? '/admin/batches'
          : log.targetType === 'event'
            ? '/admin/events'
            : log.targetType === 'competition' && log.targetId
              ? `/admin/manage/${log.targetId}`
              : '/admin/audit-logs',
    }));

    if (items.length >= 4) return items.slice(0, 6);

    // Supplement strictly with REAL database records (never fabricated)
    const realSupplement = [];
    students.slice(0, 3).forEach(s => {
      if (s.createdAt) {
        realSupplement.push({
          id: `stu_${s.id}`,
          type: 'student_created',
          title: 'Student enrolled',
          description: `${s.name || s.studentId || 'Student'} joined ${s.batch ? `(${s.batch})` : 'the institute'}`,
          actor: 'Directory',
          timestamp: s.createdAt,
          to: '/admin/students',
        });
      }
    });
    events.slice(0, 3).forEach(ev => {
      if (ev.createdAt || ev.eventDate) {
        realSupplement.push({
          id: `evt_${ev.id}`,
          type: 'event_scheduled',
          title: 'Event scheduled',
          description: ev.title || 'Upcoming typing event',
          actor: 'Events',
          timestamp: ev.createdAt || ev.eventDate,
          to: '/admin/events',
        });
      }
    });
    competitions.slice(0, 3).forEach(c => {
      if (c.createdAt) {
        realSupplement.push({
          id: `cmp_${c.id}`,
          type: c.status === 'active' ? 'competition_started' : 'competition_created',
          title: c.status === 'active' ? 'Match live' : 'Competition created',
          description: c.title || 'Typing competition',
          actor: 'Competitions',
          timestamp: c.createdAt,
          to: `/admin/manage/${c.id}`,
        });
      }
    });

    const combined = [...items, ...realSupplement]
      .sort((a, b) => (parseTimestamp(b.timestamp)?.getTime() || 0) - (parseTimestamp(a.timestamp)?.getTime() || 0));

    return combined.slice(0, 6);
  }, [adminLogs, students, events, competitions]);

  const featuredComp = useMemo(() => {
    if (competitions.length === 0) return null;
    return competitions.find(c => c.financialSnapshot?.status === 'locked') || competitions[0];
  }, [competitions]);

  return {
    students,
    batches,
    competitions,
    events,
    enrollments,
    eventEnrollments,
    adminLogs,
    featuredComp,
    metrics,
    recentActivity,
    health,
    loading,
    refreshing,
    error,
    permissionDenied,
    refreshAll: () => fetchSnapshotData(true),
    checkHealth,
  };
}
