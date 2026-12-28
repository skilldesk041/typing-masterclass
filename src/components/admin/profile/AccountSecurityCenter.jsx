import { useEffect, useState } from 'react';
import {
  multiFactor,
  sendEmailVerification,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import {
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiKey,
  FiLock,
  FiMail,
  FiMonitor,
  FiShield,
} from 'react-icons/fi';
import { auth, db } from '../../../lib/firebase';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

function getStrength(pw) {
  if (!pw) return { label: '', pct: 0, color: 'var(--adm-border)' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', pct: 25, color: '#dc2626' };
  if (score === 2) return { label: 'Fair', pct: 50, color: '#d97706' };
  if (score === 3) return { label: 'Good', pct: 75, color: '#2563eb' };
  return { label: 'Strong', pct: 100, color: '#16a34a' };
}

export default function AccountSecurityCenter({ user, userData, changePassword }) {
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [sessions, setSessions] = useState([]);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const hasPasswordProvider = (user?.providerData || []).some(p => p.providerId === 'password');
  let mfaCount = 0;
  try {
    if (auth.currentUser) {
      mfaCount = multiFactor(auth.currentUser).enrolledFactors?.length || 0;
    }
  } catch {
    mfaCount = 0;
  }

  useEffect(() => {
    if (!userData?.instituteId) return;
    getDocs(query(collection(db, 'session_logs'), where('instituteId', '==', userData.instituteId), limit(12)))
      .then(snap => {
        const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        rows.sort((a, b) => (b.loginAt || '').localeCompare(a.loginAt || ''));
        setSessions(rows.slice(0, 8));
      })
      .catch(() => {});
  }, [userData?.instituteId]);

  const strength = getStrength(newPw);

  const handleChangePw = async (e) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      setMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPw.length < 6) {
      setMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    setSavingPw(true);
    setMsg({ type: '', text: '' });
    try {
      await changePassword(currentPw, newPw);
      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.INSTITUTE_SETTINGS_CHANGED,
        category: AUDIT_CATEGORIES.SECURITY,
        targetType: 'user',
        targetId: user.uid,
        severity: AUDIT_SEVERITY.MEDIUM,
        metadata: { summary: 'Administrator password changed' },
      });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setMsg({ type: 'success', text: 'Password updated successfully!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to update password. Re-check current password.' });
    } finally {
      setSavingPw(false);
    }
  };

  const handleSendVerification = async () => {
    if (!auth.currentUser) return;
    setSendingVerify(true);
    setMsg({ type: '', text: '' });
    try {
      await sendEmailVerification(auth.currentUser);
      setMsg({ type: 'success', text: 'Verification email sent! Check your inbox.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Could not send verification email.' });
    } finally {
      setSendingVerify(false);
    }
  };

  const handleSendReset = async () => {
    if (!user?.email) return;
    setSendingReset(true);
    setMsg({ type: '', text: '' });
    try {
      await sendPasswordResetEmail(auth, user.email);
      setMsg({ type: 'success', text: `Password reset link sent to ${user.email}.` });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Could not send reset email.' });
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg.text && (
        <div className={`apc-msg ${msg.type}`}>
          <FiCheckCircle size={14} /> {msg.text}
        </div>
      )}

      <div className="apc-two-col">
        {/* Security Status */}
        <section className="apc-card">
          <h2 className="apc-card-title">
            <FiShield size={16} style={{ color: 'var(--adm-primary)' }} /> Security Overview
          </h2>
          <p className="apc-card-sub">Live status from Firebase Authentication</p>

          <div className="apc-row-item" style={{ marginBottom: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FiMail size={14} /> Email Verification
            </span>
            {user?.emailVerified ? (
              <span className="adm-delta up">Verified</span>
            ) : (
              <button type="button" className="btn btn-sm btn-secondary" disabled={sendingVerify} onClick={handleSendVerification}>
                {sendingVerify ? 'Sending...' : 'Verify Email'}
              </button>
            )}
          </div>

          <div className="apc-row-item" style={{ marginBottom: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FiKey size={14} /> Password Auth
            </span>
            <span className={`adm-delta ${hasPasswordProvider ? 'up' : 'flat'}`}>
              {hasPasswordProvider ? 'Configured' : 'Provider Managed'}
            </span>
          </div>

          <div className="apc-row-item">
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FiLock size={14} /> Multi-Factor Auth (MFA)
            </span>
            <span className={`adm-delta ${mfaCount > 0 ? 'up' : 'flat'}`}>
              {mfaCount > 0 ? `${mfaCount} Enrolled` : 'Not Enrolled'}
            </span>
          </div>

          <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)', marginTop: 10, lineHeight: 1.5 }}>
            Note: Enrolling new SMS/TOTP MFA factors requires Firebase Identity Platform to be enabled on your Firebase project.
          </div>
        </section>

        {/* Change Password */}
        <section className="apc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
            <div>
              <h2 className="apc-card-title">
                <FiLock size={16} style={{ color: 'var(--adm-primary)' }} /> Password Management
              </h2>
              <p className="apc-card-sub" style={{ marginBottom: 0 }}>Passwords are never stored in Firestore.</p>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleSendReset} disabled={sendingReset}>
              {sendingReset ? 'Sending...' : 'Send Reset Link'}
            </button>
          </div>

          {hasPasswordProvider ? (
            <form onSubmit={handleChangePw} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="apc-field">
                <label className="apc-label">Current Password</label>
                <div style={{ position: 'relative' }}>
                  <input type={showPw ? 'text' : 'password'} className="apc-input" value={currentPw} onChange={e => setCurrentPw(e.target.value)} required placeholder="Enter current password" />
                  <button
                    type="button"
                    onClick={() => setShowPw(p => !p)}
                    aria-label="Toggle password visibility"
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', border: 'none', background: 'none', color: 'var(--adm-text-secondary)', cursor: 'pointer' }}
                  >
                    {showPw ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                  </button>
                </div>
              </div>

              <div className="apc-field">
                <label className="apc-label">New Password</label>
                <input type={showPw ? 'text' : 'password'} className="apc-input" value={newPw} onChange={e => setNewPw(e.target.value)} required placeholder="Min. 6 characters" />
                {newPw && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <div style={{ flex: 1, height: 5, borderRadius: 99, background: 'var(--adm-border)', overflow: 'hidden' }}>
                      <div style={{ width: `${strength.pct}%`, height: '100%', background: strength.color, transition: 'width 0.2s' }} />
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 600, color: strength.color }}>{strength.label}</span>
                  </div>
                )}
              </div>

              <div className="apc-field">
                <label className="apc-label">Confirm New Password</label>
                <input type={showPw ? 'text' : 'password'} className="apc-input" value={confirmPw} onChange={e => setConfirmPw(e.target.value)} required placeholder="Re-enter new password" />
              </div>

              <button type="submit" className="btn btn-sm btn-primary" disabled={savingPw} style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          ) : (
            <div className="apc-msg info">
              This account signs in via an external provider. Manage your password directly with your identity provider.
            </div>
          )}
        </section>
      </div>

      {/* Real Session & Login History */}
      <section className="apc-card">
        <h2 className="apc-card-title">
          <FiMonitor size={16} style={{ color: 'var(--adm-primary)' }} /> Current Session &amp; Recent Logins
        </h2>
        <p className="apc-card-sub">Live authentication metadata and recorded institute session logs</p>

        <div className="apc-row-item" style={{ marginBottom: 12 }}>
          <div>
            <strong>Current Admin Session</strong>
            <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>
              Last sign-in: {user?.metadata?.lastSignInTime ? new Date(user.metadata.lastSignInTime).toLocaleString('en-IN') : 'Active now'}
            </div>
          </div>
          <span className="adm-delta up">Active Now</span>
        </div>

        {sessions.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--adm-text-secondary)', padding: '12px 0' }}>
            No additional recorded login sessions found yet.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', minWidth: 560 }}>
              <thead>
                <tr>
                  <th>User / ID</th>
                  <th>Device / OS</th>
                  <th>Browser</th>
                  <th>Login Time</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 12 }}>
                    <td style={{ padding: '9px 8px' }}>{s.name || s.studentId || 'Session'}</td>
                    <td style={{ padding: '9px 8px' }}>{[s.device, s.os].filter(Boolean).join(' · ') || '—'}</td>
                    <td style={{ padding: '9px 8px' }}>{s.browser || '—'}</td>
                    <td style={{ padding: '9px 8px', color: 'var(--adm-text-secondary)' }}>
                      {s.loginAt ? new Date(s.loginAt).toLocaleString('en-IN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
