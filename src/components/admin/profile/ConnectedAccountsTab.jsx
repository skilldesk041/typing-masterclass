import { useState } from 'react';
import { GoogleAuthProvider, linkWithPopup, unlink } from 'firebase/auth';
import { FiCheckCircle, FiLink, FiMail } from 'react-icons/fi';
import { auth } from '../../../lib/firebase';

export default function ConnectedAccountsTab({ user }) {
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState('');

  const providers = user?.providerData || [];
  const hasGoogle = providers.some(p => p.providerId === 'google.com');
  const hasPassword = providers.some(p => p.providerId === 'password');
  const canUnlink = providers.length > 1;

  const handleLinkGoogle = async () => {
    if (!auth.currentUser) return;
    setBusy('google');
    setMsg({ type: '', text: '' });
    try {
      await linkWithPopup(auth.currentUser, new GoogleAuthProvider());
      setMsg({ type: 'success', text: 'Google account linked successfully!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Could not link Google account.' });
    } finally {
      setBusy('');
    }
  };

  const handleUnlink = async (providerId) => {
    if (!auth.currentUser || !canUnlink) return;
    setBusy(providerId);
    setMsg({ type: '', text: '' });
    try {
      await unlink(auth.currentUser, providerId);
      setMsg({ type: 'success', text: 'Provider unlinked successfully.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Could not unlink provider.' });
    } finally {
      setBusy('');
    }
  };

  return (
    <section className="apc-card">
      <h2 className="apc-card-title">
        <FiLink size={16} style={{ color: 'var(--adm-primary)' }} /> Connected Accounts
      </h2>
      <p className="apc-card-sub">
        Only providers configured in Firebase Authentication are shown. You cannot unlink your last sign-in method.
      </p>

      {msg.text && (
        <div className={`apc-msg ${msg.type}`}>
          <FiCheckCircle size={14} /> {msg.text}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="apc-row-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FiMail size={16} style={{ color: 'var(--adm-primary)' }} />
            <div>
              <strong>Email &amp; Password</strong>
              <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>
                {hasPassword ? user?.email : 'Not linked'}
              </div>
            </div>
          </div>
          {hasPassword ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="adm-delta up">Connected</span>
              {canUnlink && (
                <button type="button" className="btn btn-sm btn-secondary" disabled={busy === 'password'} onClick={() => handleUnlink('password')}>
                  Disconnect
                </button>
              )}
            </div>
          ) : (
            <span className="adm-delta flat">Not configured</span>
          )}
        </div>

        <div className="apc-row-item">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 15, color: '#ea4335', width: 16, textAlign: 'center' }}>G</span>
            <div>
              <strong>Google Account</strong>
              <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>
                {hasGoogle ? providers.find(p => p.providerId === 'google.com')?.email || 'Linked' : 'Not linked'}
              </div>
            </div>
          </div>
          {hasGoogle ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="adm-delta up">Connected</span>
              {canUnlink && (
                <button type="button" className="btn btn-sm btn-secondary" disabled={busy === 'google.com'} onClick={() => handleUnlink('google.com')}>
                  Disconnect
                </button>
              )}
            </div>
          ) : (
            <button type="button" className="btn btn-sm btn-primary" disabled={busy === 'google'} onClick={handleLinkGoogle}>
              {busy === 'google' ? 'Connecting...' : 'Connect Google'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
