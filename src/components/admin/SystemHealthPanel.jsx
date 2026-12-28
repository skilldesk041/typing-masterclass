import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiClock,
  FiDatabase,
  FiDollarSign,
  FiRefreshCw,
  FiServer,
  FiUsers,
} from 'react-icons/fi';

function statusBadge(ok, checking) {
  if (checking || ok === null) {
    return { label: 'Checking...', color: 'var(--adm-warning)', dot: '#d97706' };
  }
  if (ok) {
    return { label: 'Connected', color: 'var(--adm-success)', dot: '#16a34a' };
  }
  return { label: 'Offline', color: 'var(--adm-error)', dot: '#dc2626' };
}

export default function SystemHealthPanel({
  health,
  onRecheck,
  activeUsersToday = 0,
  finance,
}) {
  const backend = statusBadge(health?.backendOk, health?.checking);
  const dbStatus = statusBadge(health?.dbOk, health?.checking);
  const checkedTime = health?.lastCheckedAt
    ? new Date(health.lastCheckedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : 'Pending';

  const fmtCurrency = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

  return (
    <section className="adm-card" id="system-health" aria-label="System and Finance Overview">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">
            <FiDatabase size={16} style={{ color: 'var(--adm-primary)' }} />
            System &amp; Finance
          </h2>
          <div className="adm-card-sub">Live status &amp; institute finance summary</div>
        </div>
        <button
          type="button"
          className="adm-icon-btn"
          style={{ width: 30, height: 30 }}
          onClick={onRecheck}
          disabled={health?.checking}
          title="Re-run connectivity check"
          aria-label="Re-run connectivity check"
        >
          <FiRefreshCw size={13} className={health?.checking ? 'spin' : ''} />
        </button>
      </div>

      <div className="adm-sys-grid">
        <div className="adm-sys-list">
          <div className="adm-sys-row">
            <span className="adm-sys-lbl"><FiServer size={13} /> Auth / Backend</span>
            <span className="adm-status-pill" style={{ color: backend.color }}>
              <span className="adm-status-dot" style={{ background: backend.dot }} />
              {backend.label === 'Connected' ? 'Healthy' : backend.label}
            </span>
          </div>

          <div className="adm-sys-row">
            <span className="adm-sys-lbl"><FiDatabase size={13} /> Firestore DB</span>
            <span className="adm-status-pill" style={{ color: dbStatus.color }}>
              <span className="adm-status-dot" style={{ background: dbStatus.dot }} />
              {dbStatus.label}
              {health?.latencyMs ? ` (${health.latencyMs}ms)` : ''}
            </span>
          </div>

          <div className="adm-sys-row">
            <span className="adm-sys-lbl"><FiUsers size={13} /> Active Users (Today)</span>
            <strong style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{activeUsersToday}</strong>
          </div>

          <div className="adm-sys-row">
            <span className="adm-sys-lbl"><FiClock size={13} /> Last Check</span>
            <span style={{ fontSize: 12, color: 'var(--adm-text-secondary)' }}>{checkedTime}</span>
          </div>

          {health?.error && (
            <div style={{ fontSize: 11, color: 'var(--adm-error)', marginTop: 2 }}>
              Check warning: {health.error}
            </div>
          )}
        </div>

        {/* Real Finance Summary (NO fake subscription plan) */}
        <div className="adm-finance-box">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--adm-primary)' }}>
              <FiDollarSign size={13} /> Finance Summary
            </div>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--adm-text-secondary)' }}>Revenue</span>
                <strong style={{ color: 'var(--adm-success)' }}>{fmtCurrency(finance?.totalRevenue)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--adm-text-secondary)' }}>Prizes Paid</span>
                <strong>{fmtCurrency(finance?.totalPrizesDistributed)}</strong>
              </div>
            </div>
          </div>

          <Link
            to="/admin/finance"
            className="btn btn-sm btn-secondary"
            style={{ width: '100%', justifyContent: 'center', display: 'inline-flex', gap: 5, fontSize: 11.5 }}
          >
            Manage Finance <FiArrowRight size={12} />
          </Link>
        </div>
      </div>
    </section>
  );
}
