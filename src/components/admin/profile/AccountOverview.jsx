import { useMemo, useState } from 'react';
import {
  FiCheckCircle,
  FiCopy,
  FiDownload,
  FiDroplet,
  FiEdit3,
  FiHome,
  FiLock,
  FiShield,
  FiUser,
} from 'react-icons/fi';

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (!Number.isFinite(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AccountOverview({ user, userData, institute, onGoTab }) {
  const [copied, setCopied] = useState(false);

  const adminName = userData?.name || user?.displayName || user?.email?.split('@')[0] || 'Admin';
  const initial = (adminName || 'A')[0].toUpperCase();
  const providerIds = (user?.providerData || []).map(p => p.providerId);
  const providerLabel = providerIds.length > 0
    ? providerIds.map(p => (p === 'google.com' ? 'Google' : p === 'password' ? 'Email & Password' : p)).join(', ')
    : 'Email & Password';

  const completion = useMemo(() => {
    const items = [
      { id: 'name', label: 'Personal name added', done: Boolean(userData?.name?.trim()), tab: 'personal' },
      { id: 'phone', label: 'Contact phone added', done: Boolean(userData?.phone?.trim() || institute?.contactPhone?.trim()), tab: 'personal' },
      { id: 'inst', label: 'Institute name configured', done: Boolean(institute?.name?.trim() && institute.name !== 'My Institute'), tab: 'institute' },
      { id: 'instAddr', label: 'Institute address / city added', done: Boolean(institute?.city?.trim() || institute?.address?.trim()), tab: 'institute' },
      { id: 'verify', label: 'Email verified', done: Boolean(user?.emailVerified), tab: 'security' },
      { id: 'brand', label: 'Custom branding color or logo', done: Boolean(institute?.logoUrl?.trim() || institute?.accentColor), tab: 'branding' },
    ];
    const doneCount = items.filter(i => i.done).length;
    return { items, pct: Math.round((doneCount / items.length) * 100), doneCount, total: items.length };
  }, [user, userData, institute]);

  const handleCopyUid = () => {
    if (!user?.uid) return;
    navigator.clipboard?.writeText(user.uid).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };

  return (
    <div className="apc-overview-grid">
      {/* Left: Admin Identity Card */}
      <section className="apc-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
          <div className="apc-avatar-lg">
            {user?.photoURL ? <img src={user.photoURL} alt={adminName} /> : initial}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--adm-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {adminName}
            </div>
            <div style={{ fontSize: 12, color: 'var(--adm-text-secondary)', marginTop: 2 }}>
              {userData?.username ? `@${userData.username}` : user?.email}
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
              <span className="adm-delta up">
                {userData?.role === 'superadmin' ? 'Super Admin' : 'Administrator'}
              </span>
              <span className={`adm-delta ${user?.emailVerified ? 'up' : 'flat'}`}>
                {user?.emailVerified ? 'Email Verified' : 'Unverified'}
              </span>
            </div>
          </div>
        </div>

        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Institute</span>
          <strong style={{ textAlign: 'right' }}>{institute?.name || 'My Institute'}</strong>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Account ID</span>
          <button
            type="button"
            onClick={handleCopyUid}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              border: 'none',
              background: 'var(--adm-surface-alt)',
              color: 'var(--adm-text)',
              padding: '3px 8px',
              borderRadius: 6,
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              cursor: 'pointer',
            }}
            title="Copy Account ID"
          >
            {user?.uid ? `${user.uid.slice(0, 10)}...` : '—'}
            {copied ? <FiCheckCircle size={12} style={{ color: 'var(--adm-success)' }} /> : <FiCopy size={12} />}
          </button>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Created</span>
          <strong>{formatDate(user?.metadata?.creationTime || userData?.createdAt)}</strong>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Last Login</span>
          <strong>{formatDate(user?.metadata?.lastSignInTime)}</strong>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Sign-in Method</span>
          <strong>{providerLabel}</strong>
        </div>
      </section>

      {/* Center: Profile Completion + Quick Actions */}
      <section className="apc-card">
        <h2 className="apc-card-title">
          <FiCheckCircle size={16} style={{ color: 'var(--adm-success)' }} />
          Account Completion ({completion.pct}%)
        </h2>
        <p className="apc-card-sub">
          {completion.doneCount} of {completion.total} recommended settings configured
        </p>

        <div className="apc-progress-track" style={{ marginBottom: 14 }}>
          <div className="apc-progress-fill" style={{ width: `${completion.pct}%` }} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 18 }}>
          {completion.items.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => onGoTab(item.tab)}
              className="apc-row-item"
              style={{ width: '100%', cursor: 'pointer', textAlign: 'left', color: 'var(--adm-text)' }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FiCheckCircle
                  size={14}
                  style={{ color: item.done ? 'var(--adm-success)' : 'var(--adm-text-secondary)', opacity: item.done ? 1 : 0.45 }}
                />
                {item.label}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, color: item.done ? 'var(--adm-success)' : 'var(--adm-primary)' }}>
                {item.done ? 'Done' : 'Configure →'}
              </span>
            </button>
          ))}
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--adm-text)', marginBottom: 8 }}>Quick Actions</div>
        <div className="apc-quick-grid">
          <button type="button" className="apc-quick-btn" onClick={() => onGoTab('personal')}>
            <FiUser size={14} style={{ color: 'var(--adm-primary)' }} /> Edit Personal Profile
          </button>
          <button type="button" className="apc-quick-btn" onClick={() => onGoTab('institute')}>
            <FiHome size={14} style={{ color: 'var(--adm-primary)' }} /> Update Institute
          </button>
          <button type="button" className="apc-quick-btn" onClick={() => onGoTab('security')}>
            <FiLock size={14} style={{ color: 'var(--adm-primary)' }} /> Manage Security
          </button>
          <button type="button" className="apc-quick-btn" onClick={() => onGoTab('branding')}>
            <FiDroplet size={14} style={{ color: 'var(--adm-primary)' }} /> Branding Studio
          </button>
          <button type="button" className="apc-quick-btn" onClick={() => onGoTab('activity')}>
            <FiEdit3 size={14} style={{ color: 'var(--adm-primary)' }} /> Audit Logs
          </button>
          <button type="button" className="apc-quick-btn" onClick={() => onGoTab('privacy')}>
            <FiDownload size={14} style={{ color: 'var(--adm-primary)' }} /> Export Account Data
          </button>
        </div>
      </section>

      {/* Right: Security & Permissions Summary */}
      <section className="apc-card">
        <h2 className="apc-card-title">
          <FiShield size={16} style={{ color: 'var(--adm-primary)' }} />
          Access &amp; Security Summary
        </h2>
        <p className="apc-card-sub">Current role permissions enforced by Firebase Rules</p>

        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Effective Role</span>
          <strong style={{ textTransform: 'capitalize' }}>{userData?.role || 'admin'}</strong>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Institute Scope</span>
          <strong style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
            {userData?.instituteId ? `${userData.instituteId.slice(0, 10)}...` : '—'}
          </strong>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Student &amp; Batch Access</span>
          <span className="adm-delta up">Full</span>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Competitions &amp; Events</span>
          <span className="adm-delta up">Full</span>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Finance &amp; Gateways</span>
          <span className="adm-delta up">Authorized</span>
        </div>
        <div className="apc-kv-row">
          <span style={{ color: 'var(--adm-text-secondary)' }}>Privilege Escalation</span>
          <span className="adm-delta flat">Blocked</span>
        </div>

        <button
          type="button"
          className="btn btn-sm btn-secondary"
          onClick={() => onGoTab('security')}
          style={{ width: '100%', justifyContent: 'center', marginTop: 14 }}
        >
          Open Security Center
        </button>
      </section>
    </div>
  );
}
