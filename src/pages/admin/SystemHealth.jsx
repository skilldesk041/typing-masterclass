import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  FiActivity,
  FiAlertTriangle,
  FiBarChart2,
  FiBell,
  FiCheckCircle,
  FiClock,
  FiCpu,
  FiDatabase,
  FiDollarSign,
  FiDownload,
  FiExternalLink,
  FiGlobe,
  FiHardDrive,
  FiLayers,
  FiLock,
  FiRefreshCw,
  FiSearch,
  FiServer,
  FiSettings,
  FiShield,
  FiUsers,
} from 'react-icons/fi';
import { auth, db, functions } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import Seo from '../../components/Seo';
import {
  CLOUD_FUNCTIONS_INVENTORY,
  COLLECTIONS_META,
  CONSOLE_LINKS,
  DEPLOYED_INDEXES,
  FUNCTIONS_REGION,
  FUNCTIONS_RUNTIME,
  PROJECT_ID,
  SPARK_REFERENCE_ALLOWANCES,
  VERCEL_REGION,
  VERCEL_SECURITY_HEADERS,
} from '../../components/admin/health/healthConstants';
import '../../components/admin/health/health.css';

const TABS = [
  { id: 'overview', label: 'Overview', icon: FiActivity },
  { id: 'usage', label: 'Firebase Usage', icon: FiBarChart2 },
  { id: 'database', label: 'Database', icon: FiDatabase },
  { id: 'auth', label: 'Authentication', icon: FiUsers },
  { id: 'logins', label: 'Login History', icon: FiClock },
  { id: 'functions', label: 'Cloud Functions', icon: FiCpu },
  { id: 'storage', label: 'Storage', icon: FiHardDrive },
  { id: 'network', label: 'Network & API', icon: FiGlobe },
  { id: 'errors', label: 'Error Monitoring', icon: FiAlertTriangle },
  { id: 'audit', label: 'Audit Logs', icon: FiShield },
  { id: 'security', label: 'Security', icon: FiLock },
  { id: 'billing', label: 'Billing & Quotas', icon: FiDollarSign },
  { id: 'backup', label: 'Backup & Recovery', icon: FiLayers },
  { id: 'deployments', label: 'Deployments', icon: FiServer },
  { id: 'alerts', label: 'Alerts', icon: FiBell },
  { id: 'settings', label: 'Settings', icon: FiSettings },
];

const StatusPill = ({ state }) => {
  const map = {
    healthy: { cls: 'healthy', label: 'Healthy' },
    degraded: { cls: 'degraded', label: 'Degraded' },
    unavailable: { cls: 'unavailable', label: 'Unavailable' },
    not_configured: { cls: 'unknown', label: 'Not Configured' },
    unknown: { cls: 'unknown', label: 'Unknown' },
  };
  const m = map[state] || map.unknown;
  return (
    <span className={`sh-status ${m.cls}`}>
      <span className="sh-dot" /> {m.label}
    </span>
  );
};

export default function SystemHealth() {
  const { user, userData } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab = TABS.some(t => t.id === rawTab) ? rawTab : 'overview';

  const instituteId = userData?.instituteId || '';

  const goTab = (id) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', id);
    setSearchParams(next, { replace: true });
  };

  // Live probe state
  const [probes, setProbes] = useState({
    auth: { state: 'unknown', detail: 'Not checked yet' },
    firestore: { state: 'unknown', latencyMs: null, detail: 'Not checked yet' },
    clock: { state: 'unknown', latencyMs: null, driftMs: null, detail: 'Not checked yet' },
    network: { state: typeof navigator !== 'undefined' && navigator.onLine ? 'healthy' : 'unavailable', detail: 'Browser connectivity' },
    lastCheckedAt: null,
    checking: false,
  });
  const lastCheckTsRef = useRef(0);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [probeErrors, setProbeErrors] = useState([]);

  // Lazy tab data states
  const [dbCounts, setDbCounts] = useState(null);
  const [dbLoading, setDbLoading] = useState(false);

  const [sessionLogs, setSessionLogs] = useState(null);
  const [auditLogs, setAuditLogs] = useState(null);
  const [logSearch, setLogSearch] = useState('');
  const [fnFilter, setFnFilter] = useState('ALL');
  const [fnSearch, setFnSearch] = useState('');

  // Alert thresholds (persisted in users/{uid}.preferences.monitoringAlerts)
  const savedAlerts = userData?.preferences?.monitoringAlerts || {};
  const [alertThresh, setAlertThresh] = useState({
    readsWarnPct: savedAlerts.readsWarnPct ?? 75,
    writesWarnPct: savedAlerts.writesWarnPct ?? 75,
    latencyWarnMs: savedAlerts.latencyWarnMs ?? 1200,
    errorAlerts: savedAlerts.errorAlerts !== false,
  });
  const [alertMsg, setAlertMsg] = useState('');

  const runHealthCheck = useCallback(async (bypassCooldown = false) => {
    const now = Date.now();
    if (!bypassCooldown && now - lastCheckTsRef.current < 8000) {
      setCooldownLeft(Math.ceil((8000 - (now - lastCheckTsRef.current)) / 1000));
      return;
    }
    lastCheckTsRef.current = now;
    setCooldownLeft(0);
    setProbes(prev => ({ ...prev, checking: true }));
    const errs = [];

    // 1. Auth & network
    const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
    const authState = online && auth.currentUser ? 'healthy' : online ? 'degraded' : 'unavailable';

    // 2. Firestore real read ping
    let fsRes = { state: 'unavailable', latencyMs: null, detail: 'Read failed' };
    try {
      const t0 = performance.now();
      await getDoc(doc(db, 'settings', 'playground'));
      const ms = Math.max(1, Math.round(performance.now() - t0));
      fsRes = {
        state: ms > 1500 ? 'degraded' : 'healthy',
        latencyMs: ms,
        detail: `Verified read (${ms}ms)`,
      };
    } catch (err) {
      fsRes = { state: 'unavailable', latencyMs: null, detail: err?.code || 'Read error' };
      errs.push({ id: `fs_${Date.now()}`, service: 'Firestore', code: err?.code || 'READ_ERR', message: err?.message || 'Read probe failed', time: new Date().toISOString() });
    }

    // 3. Competition Clock callable real ping
    let clkRes = { state: 'unknown', latencyMs: null, driftMs: null, detail: 'Callable unavailable' };
    try {
      const t0 = performance.now();
      const clockFn = httpsCallable(functions, 'getCompetitionClock');
      const resp = await clockFn();
      const ms = Math.max(1, Math.round(performance.now() - t0));
      const serverMs = resp?.data?.serverTimeMs;
      const drift = Number.isFinite(serverMs) ? Math.round(serverMs - Date.now()) : null;
      clkRes = {
        state: ms > 2500 ? 'degraded' : 'healthy',
        latencyMs: ms,
        driftMs: drift,
        detail: `Callable OK (${ms}ms${drift !== null ? `, drift ${drift}ms` : ''})`,
      };
    } catch (err) {
      clkRes = { state: 'degraded', latencyMs: null, driftMs: null, detail: err?.code || 'Callable unreachable' };
      errs.push({ id: `clk_${Date.now()}`, service: 'Competition Clock', code: err?.code || 'FN_ERR', message: err?.message || 'Clock callable failed', time: new Date().toISOString() });
    }

    if (errs.length > 0) {
      setProbeErrors(prev => [...errs, ...prev].slice(0, 30));
    }

    setProbes({
      auth: { state: authState, detail: auth.currentUser ? `UID active (${auth.currentUser.email || 'admin'})` : 'No active user' },
      firestore: fsRes,
      clock: clkRes,
      network: { state: online ? 'healthy' : 'unavailable', detail: online ? 'Online' : 'Offline' },
      lastCheckedAt: new Date().toISOString(),
      checking: false,
    });
  }, []);

  // Run initial health check once on mount
  useEffect(() => {
    const timer = setTimeout(() => { runHealthCheck(true); }, 0);
    return () => clearTimeout(timer);
  }, [runHealthCheck]);

  // Lazy-load efficient getCountFromServer counts only when database/usage/auth tabs open
  useEffect(() => {
    if (!['database', 'usage', 'auth'].includes(activeTab) || dbCounts !== null || dbLoading) return;
    let active = true;
    setTimeout(() => { if (active) setDbLoading(true); }, 0);
    Promise.all(
      COLLECTIONS_META.map(async (c) => {
        try {
          const snap = await getCountFromServer(collection(db, c.name));
          return { ...c, count: snap.data().count, error: null };
        } catch (err) {
          return { ...c, count: null, error: err?.code || 'restricted' };
        }
      })
    ).then(res => {
      if (active) setDbCounts(res);
    }).finally(() => {
      if (active) setDbLoading(false);
    });
    return () => { active = false; };
  }, [activeTab, dbCounts, dbLoading]);

  // Lazy-load session_logs only on logins/auth tab
  useEffect(() => {
    if (!['logins', 'auth'].includes(activeTab) || sessionLogs !== null || !instituteId) return;
    let active = true;
    getDocs(query(collection(db, 'session_logs'), where('instituteId', '==', instituteId), limit(120)))
      .then(snap => {
        if (!active) return;
        const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => (b.loginAt || '').localeCompare(a.loginAt || ''));
        setSessionLogs(rows);
      })
      .catch(() => { if (active) setSessionLogs([]); });
    return () => { active = false; };
  }, [activeTab, sessionLogs, instituteId]);

  // Lazy-load adminLogs only on audit/security/errors/alerts tabs
  useEffect(() => {
    if (!['audit', 'security', 'errors', 'alerts'].includes(activeTab) || auditLogs !== null || !instituteId) return;
    let active = true;
    getDocs(query(collection(db, 'adminLogs'), where('instituteId', '==', instituteId), limit(150)))
      .then(snap => {
        if (!active) return;
        const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
        setAuditLogs(rows);
      })
      .catch(() => { if (active) setAuditLogs([]); });
    return () => { active = false; };
  }, [activeTab, auditLogs, instituteId]);

  const overallState = useMemo(() => {
    if (probes.firestore.state === 'unavailable' || probes.network.state === 'unavailable') return 'unavailable';
    if (probes.firestore.state === 'degraded' || probes.clock.state === 'degraded' || probes.auth.state === 'degraded') return 'degraded';
    if (probes.firestore.state === 'healthy' && probes.auth.state === 'healthy') return 'healthy';
    return 'unknown';
  }, [probes]);

  const filteredFunctions = useMemo(() => {
    const q = fnSearch.trim().toLowerCase();
    return CLOUD_FUNCTIONS_INVENTORY.filter(f => {
      if (fnFilter !== 'ALL' && !f.trigger.toLowerCase().includes(fnFilter.toLowerCase())) return false;
      if (q && !`${f.name} ${f.module} ${f.desc}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fnFilter, fnSearch]);

  const filteredLogins = useMemo(() => {
    if (!sessionLogs) return [];
    const q = logSearch.trim().toLowerCase();
    return sessionLogs.filter(s =>
      !q || `${s.name || ''} ${s.studentId || ''} ${s.device || ''} ${s.browser || ''} ${s.os || ''}`.toLowerCase().includes(q)
    );
  }, [sessionLogs, logSearch]);

  const filteredAudit = useMemo(() => {
    if (!auditLogs) return [];
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter(l =>
      !q || `${l.action || ''} ${l.category || ''} ${l.actorName || ''} ${l.targetId || ''}`.toLowerCase().includes(q)
    );
  }, [auditLogs, logSearch]);

  const securityEvents = useMemo(
    () => (auditLogs || []).filter(l => l.category === 'SECURITY' || ['HIGH', 'CRITICAL'].includes(l.severity)),
    [auditLogs]
  );

  const exportCsv = (filename, headers, rows) => {
    const lines = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveAlertSettings = async () => {
    if (!user?.uid) return;
    setAlertMsg('');
    try {
      await setDoc(doc(db, 'users', user.uid), {
        preferences: {
          ...(userData?.preferences || {}),
          monitoringAlerts: { ...alertThresh, updatedAt: new Date().toISOString() },
        },
      }, { merge: true });
      setAlertMsg('Alert thresholds saved to your admin profile.');
    } catch (err) {
      setAlertMsg(`Error: ${err?.message || 'Failed to save.'}`);
    }
  };

  return (
    <div className="sh-root fade-in">
      <Seo title="System Health & Infrastructure — Z Typers Admin" />

      {/* Header */}
      <div className="sh-header">
        <div>
          <h1 className="sh-title">System Health &amp; Infrastructure</h1>
          <p className="sh-sub">
            Project <code>{PROJECT_ID}</code> &middot; Region <code>{FUNCTIONS_REGION}</code> &middot; Live diagnostics (no fabricated metrics)
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <StatusPill state={overallState} />
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={probes.checking}
            onClick={() => runHealthCheck(false)}
          >
            <FiRefreshCw size={13} className={probes.checking ? 'spin' : ''} />
            {probes.checking ? 'Checking...' : cooldownLeft > 0 ? `Wait ${cooldownLeft}s` : 'Run Health Check'}
          </button>
        </div>
      </div>

      {/* 16 Tabs */}
      <nav className="sh-tabs" aria-label="System health sections">
        {TABS.map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => goTab(t.id)}
              className={`sh-tab ${activeTab === t.id ? 'active' : ''}`}
              aria-current={activeTab === t.id ? 'page' : undefined}
            >
              <Icon size={13} /> {t.label}
            </button>
          );
        })}
      </nav>

      {/* ==================== 1. OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <>
          <div className="sh-kpi-grid">
            <div className="sh-kpi">
              <div className="sh-kpi-lbl"><FiActivity size={13} /> Overall Status</div>
              <div className="sh-kpi-val" style={{ textTransform: 'capitalize' }}>{overallState}</div>
              <div className="sh-kpi-sub">Based on live probes</div>
            </div>
            <div className="sh-kpi">
              <div className="sh-kpi-lbl"><FiDatabase size={13} /> Firestore Latency</div>
              <div className="sh-kpi-val">{probes.firestore.latencyMs !== null ? `${probes.firestore.latencyMs}ms` : '—'}</div>
              <div className="sh-kpi-sub">{probes.firestore.detail}</div>
            </div>
            <div className="sh-kpi">
              <div className="sh-kpi-lbl"><FiClock size={13} /> Competition Clock</div>
              <div className="sh-kpi-val">{probes.clock.latencyMs !== null ? `${probes.clock.latencyMs}ms` : '—'}</div>
              <div className="sh-kpi-sub">{probes.clock.driftMs !== null ? `Clock drift: ${probes.clock.driftMs}ms` : probes.clock.detail}</div>
            </div>
            <div className="sh-kpi">
              <div className="sh-kpi-lbl"><FiCpu size={13} /> Cloud Functions</div>
              <div className="sh-kpi-val">{CLOUD_FUNCTIONS_INVENTORY.length}</div>
              <div className="sh-kpi-sub">Exported in functions/index.js</div>
            </div>
          </div>

          <section className="sh-card">
            <h2 className="sh-card-title">Live Service Diagnostics</h2>
            <p className="sh-card-sub">
              Last checked: {probes.lastCheckedAt ? new Date(probes.lastCheckedAt).toLocaleString('en-IN') : 'Pending'}
            </p>
            <div className="sh-service-grid">
              {[
                { name: 'Firebase Authentication', state: probes.auth.state, detail: probes.auth.detail, link: CONSOLE_LINKS.authUsers },
                { name: 'Cloud Firestore', state: probes.firestore.state, detail: probes.firestore.detail, link: CONSOLE_LINKS.firestoreUsage },
                { name: 'Competition Clock Fn', state: probes.clock.state, detail: probes.clock.detail, link: CONSOLE_LINKS.functions },
                { name: 'Browser Network', state: probes.network.state, detail: probes.network.detail, link: null },
                { name: 'Firebase Storage', state: 'not_configured', detail: 'Not initialized in src/lib/firebase.js', link: CONSOLE_LINKS.storage },
                { name: 'Vercel Deployment API', state: 'not_configured', detail: 'Requires server-side VERCEL_TOKEN', link: CONSOLE_LINKS.vercelDashboard },
              ].map(s => (
                <div key={s.name} className="sh-service-card">
                  <div className="sh-service-top">
                    <strong style={{ fontSize: 13 }}>{s.name}</strong>
                    <StatusPill state={s.state} />
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>{s.detail}</div>
                  {s.link && (
                    <a href={s.link} target="_blank" rel="noreferrer" className="sh-console-link">
                      Open Console <FiExternalLink size={11} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* ==================== 2. FIREBASE USAGE ==================== */}
      {activeTab === 'usage' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiBarChart2 size={15} /> Firebase Usage &amp; Project Metadata</h2>
          <p className="sh-card-sub">Authoritative project configuration &amp; Cloud Monitoring setup</p>
          <div className="sh-note">
            Real-time billable read/write/delete counters from Google Cloud require the server-side <strong>Cloud Monitoring API</strong> with a least-privilege IAM service account (<code>roles/monitoring.viewer</code>). Those credentials are never exposed to the browser. View authoritative usage directly in the Firebase Console below.
          </div>
          <div className="sh-kv"><span>Project ID</span><strong style={{ fontFamily: 'var(--font-mono)' }}>{PROJECT_ID}</strong></div>
          <div className="sh-kv"><span>Functions Region</span><strong>{FUNCTIONS_REGION}</strong></div>
          <div className="sh-kv"><span>Functions Runtime</span><strong>{FUNCTIONS_RUNTIME}</strong></div>
          <div className="sh-kv"><span>Firestore Monitoring API</span><StatusPill state="not_configured" /></div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 14 }}>
            <a href={CONSOLE_LINKS.firestoreUsage} target="_blank" rel="noreferrer" className="sh-console-link">Firestore Usage Console <FiExternalLink size={11} /></a>
            <a href={CONSOLE_LINKS.gcpMonitoring} target="_blank" rel="noreferrer" className="sh-console-link">GCP Monitoring <FiExternalLink size={11} /></a>
            <a href={CONSOLE_LINKS.firebaseOverview} target="_blank" rel="noreferrer" className="sh-console-link">Firebase Overview <FiExternalLink size={11} /></a>
          </div>
        </section>
      )}

      {/* ==================== 3. DATABASE INSPECTOR ==================== */}
      {activeTab === 'database' && (
        <>
          <section className="sh-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <div>
                <h2 className="sh-card-title"><FiDatabase size={15} /> Collection Document Counts</h2>
                <p className="sh-card-sub" style={{ marginBottom: 0 }}>Uses efficient <code>getCountFromServer()</code> aggregation (no full collection scans)</p>
              </div>
              <a href={CONSOLE_LINKS.firestoreIndexes} target="_blank" rel="noreferrer" className="sh-console-link">Manage Indexes <FiExternalLink size={11} /></a>
            </div>
            {dbLoading ? (
              <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)' }}>Running server-side counts...</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table" style={{ width: '100%', minWidth: 560 }}>
                  <thead>
                    <tr>
                      <th>Collection</th>
                      <th>Module</th>
                      <th>Purpose</th>
                      <th style={{ textAlign: 'right' }}>Document Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(dbCounts || COLLECTIONS_META).map(c => (
                      <tr key={c.name} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12.5 }}>
                        <td style={{ padding: '9px 8px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{c.name}</td>
                        <td style={{ padding: '9px 8px' }}>{c.module}</td>
                        <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>{c.note}</td>
                        <td style={{ padding: '9px 8px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                          {c.count !== null && c.count !== undefined ? c.count.toLocaleString('en-IN') : (c.error || '—')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="sh-card">
            <h2 className="sh-card-title">Deployed Composite Indexes</h2>
            <p className="sh-card-sub">From <code>firestore.indexes.json</code></p>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr><th>Collection</th><th>Fields</th><th>Scope</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {DEPLOYED_INDEXES.map((ix, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12.2 }}>
                      <td style={{ padding: '9px 8px', fontFamily: 'var(--font-mono)' }}>{ix.collection}</td>
                      <td style={{ padding: '9px 8px' }}>{ix.fields}</td>
                      <td style={{ padding: '9px 8px' }}>{ix.scope}</td>
                      <td style={{ padding: '9px 8px' }}>{ix.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* ==================== 4. AUTHENTICATION ==================== */}
      {activeTab === 'auth' && (
        <section className="sh-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            <div>
              <h2 className="sh-card-title"><FiUsers size={15} /> Authentication Monitoring</h2>
              <p className="sh-card-sub" style={{ marginBottom: 0 }}>Live status for current admin &amp; recorded institute sessions</p>
            </div>
            <a href={CONSOLE_LINKS.authUsers} target="_blank" rel="noreferrer" className="sh-console-link">Firebase Auth Users <FiExternalLink size={11} /></a>
          </div>
          <div className="sh-kv"><span>Current Authenticated Admin</span><strong>{user?.email || '—'}</strong></div>
          <div className="sh-kv"><span>Email Verified</span><StatusPill state={user?.emailVerified ? 'healthy' : 'degraded'} /></div>
          <div className="sh-kv"><span>Role Claim</span><strong>{userData?.role || 'admin'}</strong></div>
          <div className="sh-kv"><span>Recorded Student Docs</span><strong>{dbCounts?.find(c => c.name === 'students')?.count ?? 'Loading...'}</strong></div>
          <div className="sh-kv"><span>Recent Login Logs Loaded</span><strong>{sessionLogs ? sessionLogs.length : 'Loading...'}</strong></div>
          <div className="sh-note" style={{ marginTop: 14, marginBottom: 0 }}>
            Full cross-project Firebase Auth user listing requires the privileged <code>listAllUsers</code> Cloud Function (superadmin only).
          </div>
        </section>
      )}

      {/* ==================== 5. LOGIN HISTORY ==================== */}
      {activeTab === 'logins' && (
        <section className="sh-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 className="sh-card-title"><FiClock size={15} /> Login History</h2>
              <p className="sh-card-sub" style={{ marginBottom: 0 }}>Recorded from <code>session_logs</code> for your institute</p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div className="adm-search-box" style={{ width: 220 }}>
                <FiSearch size={13} />
                <input className="adm-search-input" placeholder="Search user, device, browser..." value={logSearch} onChange={e => setLogSearch(e.target.value)} />
              </div>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                disabled={filteredLogins.length === 0}
                onClick={() => exportCsv('login-history.csv', ['Name', 'StudentID', 'Device', 'OS', 'Browser', 'LoginAt'], filteredLogins.map(s => [s.name || '', s.studentId || '', s.device || '', s.os || '', s.browser || '', s.loginAt || '']))}
              >
                <FiDownload size={13} /> Export CSV
              </button>
            </div>
          </div>
          {sessionLogs === null ? (
            <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)' }}>Loading login logs...</div>
          ) : filteredLogins.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)', padding: '16px 0' }}>No matching login records.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%', minWidth: 640 }}>
                <thead>
                  <tr><th>User</th><th>ID</th><th>Device / OS</th><th>Browser</th><th>Timestamp</th></tr>
                </thead>
                <tbody>
                  {filteredLogins.slice(0, 60).map(s => (
                    <tr key={s.id} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12 }}>
                      <td style={{ padding: '9px 8px', fontWeight: 600 }}>{s.name || 'Student'}</td>
                      <td style={{ padding: '9px 8px', fontFamily: 'var(--font-mono)' }}>{s.studentId || '—'}</td>
                      <td style={{ padding: '9px 8px' }}>{[s.device, s.os].filter(Boolean).join(' · ') || '—'}</td>
                      <td style={{ padding: '9px 8px' }}>{s.browser || '—'}</td>
                      <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>{s.loginAt ? new Date(s.loginAt).toLocaleString('en-IN') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ==================== 6. CLOUD FUNCTIONS ==================== */}
      {activeTab === 'functions' && (
        <section className="sh-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 className="sh-card-title"><FiCpu size={15} /> Cloud Functions Inventory ({CLOUD_FUNCTIONS_INVENTORY.length})</h2>
              <p className="sh-card-sub" style={{ marginBottom: 0 }}>Region: <code>{FUNCTIONS_REGION}</code> &middot; Runtime: <code>{FUNCTIONS_RUNTIME}</code></p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div className="adm-search-box" style={{ width: 200 }}>
                <FiSearch size={13} />
                <input className="adm-search-input" placeholder="Search function..." value={fnSearch} onChange={e => setFnSearch(e.target.value)} />
              </div>
              <select className="apc-select" style={{ width: 140, minHeight: 34 }} value={fnFilter} onChange={e => setFnFilter(e.target.value)}>
                <option value="ALL">All Triggers</option>
                <option value="onCall">onCall</option>
                <option value="onSchedule">onSchedule</option>
                <option value="onRequest">onRequest</option>
              </select>
              <a href={CONSOLE_LINKS.functions} target="_blank" rel="noreferrer" className="sh-console-link">Console <FiExternalLink size={11} /></a>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', minWidth: 640 }}>
              <thead>
                <tr><th>Function</th><th>Trigger</th><th>Module</th><th>Description</th></tr>
              </thead>
              <tbody>
                {filteredFunctions.map(fn => (
                  <tr key={fn.name} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12 }}>
                    <td style={{ padding: '9px 8px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{fn.name}</td>
                    <td style={{ padding: '9px 8px' }}><span className="ui-badge">{fn.trigger}</span></td>
                    <td style={{ padding: '9px 8px' }}>{fn.module}</td>
                    <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>{fn.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== 7. STORAGE ==================== */}
      {activeTab === 'storage' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiHardDrive size={15} /> Firebase Storage</h2>
          <p className="sh-card-sub">Current integration status</p>
          <div className="sh-kv"><span>SDK Initialization</span><StatusPill state="not_configured" /></div>
          <div className="sh-kv"><span>Bucket Config</span><strong style={{ fontFamily: 'var(--font-mono)' }}>{PROJECT_ID}.firebasestorage.app</strong></div>
          <div className="sh-note" style={{ marginTop: 12 }}>
            Firebase Storage SDK is not currently initialized in <code>src/lib/firebase.js</code>. Profile photos are currently compressed client-side. To enable bucket storage &amp; analytics, enable Storage in the Firebase Console and configure security rules.
          </div>
          <a href={CONSOLE_LINKS.storage} target="_blank" rel="noreferrer" className="sh-console-link">Open Firebase Storage Console <FiExternalLink size={11} /></a>
        </section>
      )}

      {/* ==================== 8. NETWORK & API ==================== */}
      {activeTab === 'network' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiGlobe size={15} /> Network &amp; API Diagnostics</h2>
          <p className="sh-card-sub">Live measured probe latencies</p>
          <div className="sh-kv"><span>Browser Online Status</span><StatusPill state={probes.network.state} /></div>
          <div className="sh-kv"><span>Firestore Read Latency</span><strong>{probes.firestore.latencyMs !== null ? `${probes.firestore.latencyMs}ms` : '—'}</strong></div>
          <div className="sh-kv"><span>Clock Callable Latency</span><strong>{probes.clock.latencyMs !== null ? `${probes.clock.latencyMs}ms` : '—'}</strong></div>
          <div className="sh-kv"><span>Server-Client Clock Drift</span><strong>{probes.clock.driftMs !== null ? `${probes.clock.driftMs}ms` : '—'}</strong></div>
          <div className="sh-kv"><span>Vercel Edge Region</span><strong>{VERCEL_REGION}</strong></div>
        </section>
      )}

      {/* ==================== 9. ERROR MONITORING ==================== */}
      {activeTab === 'errors' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiAlertTriangle size={15} /> Error Monitoring</h2>
          <p className="sh-card-sub">Live probe failures recorded during this session &amp; recent critical audit flags</p>
          {probeErrors.length === 0 && securityEvents.length === 0 ? (
            <div className="sh-note" style={{ marginBottom: 0 }}>
              <FiCheckCircle size={13} style={{ marginRight: 6, verticalAlign: -2 }} />
              No probe errors recorded in this session and no high/critical audit errors found.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {probeErrors.map(e => (
                <div key={e.id} className="apc-row-item" style={{ borderColor: 'rgba(220,38,38,0.35)' }}>
                  <div>
                    <strong style={{ color: 'var(--adm-error)' }}>{e.service}: {e.code}</strong>
                    <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>{e.message}</div>
                  </div>
                  <span style={{ fontSize: 11 }}>{new Date(e.time).toLocaleTimeString('en-IN')}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ==================== 10. AUDIT LOGS ==================== */}
      {activeTab === 'audit' && (
        <section className="sh-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <h2 className="sh-card-title"><FiShield size={15} /> Audit Log Center</h2>
              <p className="sh-card-sub" style={{ marginBottom: 0 }}>Immutable entries from <code>adminLogs</code></p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <div className="adm-search-box" style={{ width: 220 }}>
                <FiSearch size={13} />
                <input className="adm-search-input" placeholder="Search action, actor, target..." value={logSearch} onChange={e => setLogSearch(e.target.value)} />
              </div>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                disabled={filteredAudit.length === 0}
                onClick={() => exportCsv('audit-logs.csv', ['Timestamp', 'Action', 'Category', 'Actor', 'Severity', 'Target'], filteredAudit.map(l => [l.timestamp || '', l.action || '', l.category || '', l.actorName || '', l.severity || '', l.targetId || '']))}
              >
                <FiDownload size={13} /> Export CSV
              </button>
            </div>
          </div>
          {auditLogs === null ? (
            <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)' }}>Loading audit logs...</div>
          ) : filteredAudit.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)', padding: '16px 0' }}>No matching audit logs.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%', minWidth: 640 }}>
                <thead>
                  <tr><th>Action</th><th>Category</th><th>Actor</th><th>Severity</th><th>Timestamp</th></tr>
                </thead>
                <tbody>
                  {filteredAudit.slice(0, 60).map(l => (
                    <tr key={l.id} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12 }}>
                      <td style={{ padding: '9px 8px', fontWeight: 600 }}>{(l.action || 'Action').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</td>
                      <td style={{ padding: '9px 8px' }}>{l.category || '—'}</td>
                      <td style={{ padding: '9px 8px' }}>{l.actorName || 'Admin'}</td>
                      <td style={{ padding: '9px 8px' }}><span className={`adm-delta ${l.severity === 'HIGH' || l.severity === 'CRITICAL' ? 'down' : 'flat'}`}>{l.severity || 'LOW'}</span></td>
                      <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>{l.timestamp ? new Date(l.timestamp).toLocaleString('en-IN') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ==================== 11. SECURITY ==================== */}
      {activeTab === 'security' && (
        <div className="sh-two-col">
          <section className="sh-card">
            <h2 className="sh-card-title"><FiLock size={15} /> HTTP Security Headers</h2>
            <p className="sh-card-sub">Configured in <code>vercel.json</code></p>
            {VERCEL_SECURITY_HEADERS.map(h => (
              <div key={h.key} className="sh-kv">
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>{h.key}</span>
                <strong>{h.value}</strong>
              </div>
            ))}
          </section>
          <section className="sh-card">
            <h2 className="sh-card-title"><FiShield size={15} /> High / Critical Security Events</h2>
            <p className="sh-card-sub">Filtered from <code>adminLogs</code> ({securityEvents.length})</p>
            {securityEvents.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)' }}>No high or critical security events recorded.</div>
            ) : (
              securityEvents.slice(0, 8).map(e => (
                <div key={e.id} className="sh-kv">
                  <span>{e.action?.replace(/_/g, ' ')}</span>
                  <span className="adm-delta down">{e.severity}</span>
                </div>
              ))
            )}
            <a href={CONSOLE_LINKS.firestoreRules} target="_blank" rel="noreferrer" className="sh-console-link" style={{ marginTop: 12 }}>
              Inspect Security Rules <FiExternalLink size={11} />
            </a>
          </section>
        </div>
      )}

      {/* ==================== 12. BILLING & QUOTAS ==================== */}
      {activeTab === 'billing' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiDollarSign size={15} /> Billing &amp; Reference Quotas</h2>
          <p className="sh-card-sub">Live Cloud Billing invoices require BigQuery Billing Export + server-side API access</p>
          <div className="sh-note">
            No live invoice data is fabricated here. The table below shows official Firebase <strong>reference free-tier allowances</strong> for planning only. Check authoritative billing in Google Cloud Console.
          </div>
          <div style={{ overflowX: 'auto', marginBottom: 14 }}>
            <table className="data-table" style={{ width: '100%' }}>
              <thead><tr><th>Resource</th><th>Reference Allowance</th><th>Reset Window</th></tr></thead>
              <tbody>
                {SPARK_REFERENCE_ALLOWANCES.map(r => (
                  <tr key={r.resource} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12.5 }}>
                    <td style={{ padding: '9px 8px', fontWeight: 600 }}>{r.resource}</td>
                    <td style={{ padding: '9px 8px', fontFamily: 'var(--font-mono)' }}>{r.allowance}</td>
                    <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>{r.reset}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href={CONSOLE_LINKS.gcpBilling} target="_blank" rel="noreferrer" className="sh-console-link">Open Google Cloud Billing <FiExternalLink size={11} /></a>
        </section>
      )}

      {/* ==================== 13. BACKUP & RECOVERY ==================== */}
      {activeTab === 'backup' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiLayers size={15} /> Backup &amp; Recovery</h2>
          <p className="sh-card-sub">Managed Firestore exports require GCP IAM + Cloud Storage bucket</p>
          <div className="sh-kv"><span>Automated Backup Schedule</span><StatusPill state="not_configured" /></div>
          <div className="sh-note" style={{ marginTop: 12 }}>
            Run an authorized manual backup using the official Google Cloud CLI:<br />
            <code>gcloud firestore export gs://YOUR_BUCKET/backups --project={PROJECT_ID}</code>
          </div>
          <a href={CONSOLE_LINKS.gcpBackups} target="_blank" rel="noreferrer" className="sh-console-link">Open Firestore Backups Console <FiExternalLink size={11} /></a>
        </section>
      )}

      {/* ==================== 14. DEPLOYMENTS ==================== */}
      {activeTab === 'deployments' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiServer size={15} /> Vercel Deployment Configuration</h2>
          <p className="sh-card-sub">Inspected from repository <code>vercel.json</code></p>
          <div className="sh-kv"><span>Configured Region</span><strong style={{ fontFamily: 'var(--font-mono)' }}>{VERCEL_REGION}</strong></div>
          <div className="sh-kv"><span>Asset Cache Policy</span><strong>public, max-age=31536000, immutable</strong></div>
          <div className="sh-kv"><span>Live Vercel API Feed</span><StatusPill state="not_configured" /></div>
          <div className="sh-note" style={{ marginTop: 12 }}>
            To display live deployment history &amp; build statuses inside this tab, add a server-side endpoint using <code>VERCEL_TOKEN</code> (never expose it in frontend env vars).
          </div>
          <a href={CONSOLE_LINKS.vercelDashboard} target="_blank" rel="noreferrer" className="sh-console-link">Open Vercel Dashboard <FiExternalLink size={11} /></a>
        </section>
      )}

      {/* ==================== 15. ALERTS ==================== */}
      {activeTab === 'alerts' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiBell size={15} /> Usage &amp; Threshold Alerts</h2>
          <p className="sh-card-sub">Saved to your administrator profile preferences</p>
          {alertMsg && <div className="apc-msg success">{alertMsg}</div>}
          <div className="apc-form-grid" style={{ marginBottom: 14 }}>
            <div className="apc-field">
              <label className="apc-label">Firestore Reads Warning (%)</label>
              <input type="number" min={10} max={100} className="apc-input" value={alertThresh.readsWarnPct} onChange={e => setAlertThresh(p => ({ ...p, readsWarnPct: Number(e.target.value) }))} />
            </div>
            <div className="apc-field">
              <label className="apc-label">Firestore Writes Warning (%)</label>
              <input type="number" min={10} max={100} className="apc-input" value={alertThresh.writesWarnPct} onChange={e => setAlertThresh(p => ({ ...p, writesWarnPct: Number(e.target.value) }))} />
            </div>
            <div className="apc-field">
              <label className="apc-label">API Latency Warning (ms)</label>
              <input type="number" min={100} max={10000} className="apc-input" value={alertThresh.latencyWarnMs} onChange={e => setAlertThresh(p => ({ ...p, latencyWarnMs: Number(e.target.value) }))} />
            </div>
            <div className="apc-row-item" style={{ alignSelf: 'end', minHeight: 40 }}>
              <span>High-Severity Error Alerts</span>
              <button type="button" className={`apc-switch ${alertThresh.errorAlerts ? 'on' : ''}`} onClick={() => setAlertThresh(p => ({ ...p, errorAlerts: !p.errorAlerts }))}>
                <span className="apc-switch-knob" />
              </button>
            </div>
          </div>
          <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveAlertSettings}>
            Save Alert Thresholds
          </button>
        </section>
      )}

      {/* ==================== 16. MONITORING SETTINGS ==================== */}
      {activeTab === 'settings' && (
        <section className="sh-card">
          <h2 className="sh-card-title"><FiSettings size={15} /> Monitoring Settings &amp; Setup</h2>
          <p className="sh-card-sub">Keep monitoring cost low with on-demand probes and lazy-loaded tabs</p>
          <div className="sh-kv"><span>Manual Probe Cooldown</span><strong>8 seconds (rate-limited)</strong></div>
          <div className="sh-kv"><span>Background Continuous Polling</span><strong>Disabled (zero wasted reads)</strong></div>
          <div className="sh-kv"><span>Collection Counts Method</span><strong>getCountFromServer() aggregation</strong></div>
          <div className="sh-kv"><span>Inactive Tabs</span><strong>Lazy-loaded on demand</strong></div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => runHealthCheck(true)}>
              <FiRefreshCw size={13} /> Test Live Connections Now
            </button>
            <a href={CONSOLE_LINKS.gcpMonitoring} target="_blank" rel="noreferrer" className="btn btn-sm btn-secondary">
              GCP Monitoring <FiExternalLink size={12} />
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
