import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { FiAlertTriangle, FiCheckCircle, FiLogOut, FiRotateCcw } from 'react-icons/fi';
import { db } from '../../../lib/firebase';
import { confirmDialog } from '../../ConfirmDialog';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

export default function DangerZoneTab({ user, userData, updateInstitute, logout }) {
  const [busy, setBusy] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const handleResetPrefs = async () => {
    const ok = await confirmDialog('Reset all personal notification, app, and privacy preferences to defaults?');
    if (!ok) return;
    setBusy('prefs');
    setMsg({ type: '', text: '' });
    try {
      await setDoc(doc(db, 'users', user.uid), { preferences: {} }, { merge: true });
      setMsg({ type: 'success', text: 'Preferences reset to defaults.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to reset preferences.' });
    } finally {
      setBusy('');
    }
  };

  const handleResetBranding = async () => {
    const ok = await confirmDialog('Reset institute branding colors back to default Z Typers blue?');
    if (!ok) return;
    setBusy('branding');
    setMsg({ type: '', text: '' });
    try {
      await updateInstitute({ accentColor: '#2563eb', secondaryColor: '#1e293b', brandingUpdatedAt: new Date().toISOString() });
      setMsg({ type: 'success', text: 'Branding colors reset to default.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to reset branding.' });
    } finally {
      setBusy('');
    }
  };

  const handleSignOut = async () => {
    const ok = await confirmDialog('Sign out of your current admin session?');
    if (!ok) return;
    await logout();
  };

  const handleRequestDeletion = async () => {
    if (confirmText.trim() !== 'DELETE MY ACCOUNT') {
      setMsg({ type: 'error', text: 'Please type "DELETE MY ACCOUNT" exactly to submit the request.' });
      return;
    }
    setBusy('delete');
    setMsg({ type: '', text: '' });
    try {
      await setDoc(doc(db, 'users', user.uid), {
        deletionRequestedAt: new Date().toISOString(),
        accountStatus: 'deletion_requested',
      }, { merge: true });
      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.ACCOUNT_LOCKED,
        category: AUDIT_CATEGORIES.SECURITY,
        targetType: 'user',
        targetId: user.uid,
        severity: AUDIT_SEVERITY.CRITICAL,
        metadata: { summary: 'Admin requested permanent account deletion (institute records preserved)' },
      });
      setConfirmText('');
      setMsg({
        type: 'info',
        text: 'Deletion request recorded safely. Shared institute students, competitions, and financial records remain protected and are never deleted automatically.',
      });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Could not submit deletion request.' });
    } finally {
      setBusy('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg.text && (
        <div className={`apc-msg ${msg.type}`}>
          <FiCheckCircle size={14} /> {msg.text}
        </div>
      )}

      <section className="apc-card" style={{ borderColor: 'rgba(220,38,38,0.35)' }}>
        <h2 className="apc-card-title" style={{ color: 'var(--adm-error)' }}>
          <FiAlertTriangle size={16} /> Danger Zone
        </h2>
        <p className="apc-card-sub">
          Sensitive actions are separated here to protect shared institute records, students, competitions, and payment history.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="apc-row-item">
            <div>
              <strong>Reset Personal Preferences</strong>
              <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>Restores default notification, theme, and privacy options.</div>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" disabled={busy === 'prefs'} onClick={handleResetPrefs}>
              <FiRotateCcw size={13} /> Reset
            </button>
          </div>

          <div className="apc-row-item">
            <div>
              <strong>Reset Branding Colors</strong>
              <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>Reverts colors to default #2563EB without touching past certificates.</div>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" disabled={busy === 'branding'} onClick={handleResetBranding}>
              <FiRotateCcw size={13} /> Reset
            </button>
          </div>

          <div className="apc-row-item">
            <div>
              <strong>Sign Out Current Session</strong>
              <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>Ends your authenticated session on this browser.</div>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleSignOut}>
              <FiLogOut size={13} /> Sign Out
            </button>
          </div>

          <div style={{ padding: 14, borderRadius: 10, border: '1px solid rgba(220,38,38,0.35)', background: 'rgba(220,38,38,0.05)', marginTop: 6 }}>
            <strong style={{ color: 'var(--adm-error)', fontSize: 13 }}>Request Permanent Account Deletion</strong>
            <p style={{ fontSize: 12, color: 'var(--adm-text-secondary)', margin: '6px 0 10px', lineHeight: 1.5 }}>
              For safety, this submits an audited deletion request rather than wiping shared institute students, competitions, or payment logs from the browser. Type <code>DELETE MY ACCOUNT</code> below to confirm.
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                className="apc-input"
                style={{ flex: 1, minWidth: 220 }}
                value={confirmText}
                onChange={e => setConfirmText(e.target.value)}
                placeholder="Type DELETE MY ACCOUNT"
              />
              <button
                type="button"
                className="btn btn-sm btn-danger"
                disabled={busy === 'delete' || confirmText.trim() !== 'DELETE MY ACCOUNT'}
                onClick={handleRequestDeletion}
              >
                {busy === 'delete' ? 'Submitting...' : 'Submit Request'}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
