import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { FiCheckCircle, FiDatabase, FiDownload, FiSave } from 'react-icons/fi';
import { db } from '../../../lib/firebase';

export default function DataPrivacyTab({ user, userData, institute }) {
  const saved = userData?.preferences?.privacy || {};
  const [privacy, setPrivacy] = useState({
    publicProfile: saved.publicProfile !== false,
    publicContact: saved.publicContact !== false,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const sanitizeExport = () => ({
    exportedAt: new Date().toISOString(),
    account: {
      uid: user?.uid,
      email: user?.email,
      emailVerified: Boolean(user?.emailVerified),
      name: userData?.name || '',
      username: userData?.username || '',
      role: userData?.role || 'admin',
      phone: userData?.phone || '',
      bio: userData?.bio || '',
      language: userData?.language || 'en',
      timezone: userData?.timezone || 'Asia/Kolkata',
      createdAt: userData?.createdAt || user?.metadata?.creationTime || '',
    },
    institute: {
      id: institute?.id || '',
      name: institute?.name || '',
      description: institute?.description || '',
      contactEmail: institute?.contactEmail || '',
      contactPhone: institute?.contactPhone || '',
      website: institute?.website || '',
      city: institute?.city || '',
      state: institute?.state || '',
    },
  });

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(sanitizeExport(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ztypers-account-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ type: 'success', text: 'Account data exported as JSON (passwords & secrets excluded).' });
  };

  const handleExportCsv = () => {
    const data = sanitizeExport();
    const rows = [
      ['Section', 'Field', 'Value'].join(','),
      ...Object.entries(data.account).map(([k, v]) => `account,${k},"${String(v ?? '').replace(/"/g, '""')}"`),
      ...Object.entries(data.institute).map(([k, v]) => `institute,${k},"${String(v ?? '').replace(/"/g, '""')}"`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ztypers-account-data-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ type: 'success', text: 'Account data exported as CSV.' });
  };

  const handleSavePrivacy = async () => {
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await setDoc(doc(db, 'users', user.uid), {
        preferences: {
          ...(userData?.preferences || {}),
          privacy: { ...privacy, updatedAt: new Date().toISOString() },
        },
      }, { merge: true });
      setMsg({ type: 'success', text: 'Privacy preferences saved!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save privacy settings.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {msg.text && (
        <div className={`apc-msg ${msg.type}`}>
          <FiCheckCircle size={14} /> {msg.text}
        </div>
      )}

      <section className="apc-card">
        <h2 className="apc-card-title">
          <FiDownload size={16} style={{ color: 'var(--adm-primary)' }} /> Account Data Export
        </h2>
        <p className="apc-card-sub">
          Download your administrator account &amp; institute metadata. Passwords, API keys, tokens, and unrelated student records are automatically excluded.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-primary" onClick={handleExportJson}>
            <FiDownload size={13} /> Download JSON
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleExportCsv}>
            <FiDownload size={13} /> Download CSV
          </button>
        </div>
      </section>

      <section className="apc-card">
        <h2 className="apc-card-title">
          <FiDatabase size={16} style={{ color: 'var(--adm-primary)' }} /> Privacy Controls
        </h2>
        <p className="apc-card-sub">Control visibility of your profile &amp; contact details.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
          <div className="apc-row-item">
            <span>Show institute profile on public event listings</span>
            <button type="button" className={`apc-switch ${privacy.publicProfile ? 'on' : ''}`} onClick={() => setPrivacy(p => ({ ...p, publicProfile: !p.publicProfile }))} aria-label="Toggle public institute profile">
              <span className="apc-switch-knob" />
            </button>
          </div>
          <div className="apc-row-item">
            <span>Allow displaying official contact info on certificates</span>
            <button type="button" className={`apc-switch ${privacy.publicContact ? 'on' : ''}`} onClick={() => setPrivacy(p => ({ ...p, publicContact: !p.publicContact }))} aria-label="Toggle public contact display">
              <span className="apc-switch-knob" />
            </button>
          </div>
        </div>

        <button type="button" className="btn btn-sm btn-primary" onClick={handleSavePrivacy} disabled={saving}>
          <FiSave size={13} /> {saving ? 'Saving...' : 'Save Privacy Settings'}
        </button>
      </section>
    </div>
  );
}
