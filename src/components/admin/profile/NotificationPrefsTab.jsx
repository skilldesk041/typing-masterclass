import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { FiBell, FiCheckCircle, FiSave } from 'react-icons/fi';
import { db } from '../../../lib/firebase';

const NOTIF_ITEMS = [
  { key: 'newEnrollment', label: 'New student enrollment' },
  { key: 'enrollmentApproval', label: 'Enrollment approval / rejection' },
  { key: 'upcomingEvent', label: 'Upcoming event reminders' },
  { key: 'competitionStarted', label: 'Competition started' },
  { key: 'competitionCompleted', label: 'Competition completed' },
  { key: 'paymentUpdate', label: 'Payment updates' },
  { key: 'systemUpdate', label: 'Platform / system updates' },
];

export default function NotificationPrefsTab({ user, userData }) {
  const saved = userData?.preferences?.notifications || {};
  const [matrix, setMatrix] = useState(() => {
    const init = {};
    NOTIF_ITEMS.forEach(item => {
      init[item.key] = {
        inApp: saved[item.key]?.inApp !== false,
        email: Boolean(saved[item.key]?.email),
      };
    });
    return init;
  });
  const [frequency, setFrequency] = useState(saved.frequency || 'instant');
  const [sound, setSound] = useState(saved.sound !== false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const toggle = (key, channel) => {
    setMatrix(prev => ({
      ...prev,
      [key]: { ...prev[key], [channel]: !prev[key][channel] },
    }));
  };

  const handleRequestBrowserPerm = async () => {
    if (!('Notification' in window)) {
      setMsg({ type: 'error', text: 'Browser notifications are not supported on this device.' });
      return;
    }
    const perm = await Notification.requestPermission();
    setMsg({
      type: perm === 'granted' ? 'success' : 'info',
      text: `Browser notification permission: ${perm}`,
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await setDoc(doc(db, 'users', user.uid), {
        preferences: {
          ...(userData?.preferences || {}),
          notifications: { ...matrix, frequency, sound, updatedAt: new Date().toISOString() },
        },
      }, { merge: true });
      setMsg({ type: 'success', text: 'Notification preferences saved!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save preferences.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="apc-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <h2 className="apc-card-title">
            <FiBell size={16} style={{ color: 'var(--adm-primary)' }} /> Notification Preferences
          </h2>
          <p className="apc-card-sub" style={{ marginBottom: 0 }}>
            Security alerts are always enabled according to platform policy.
          </p>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" onClick={handleRequestBrowserPerm}>
          Enable Browser Alerts
        </button>
      </div>

      {msg.text && (
        <div className={`apc-msg ${msg.type}`}>
          <FiCheckCircle size={14} /> {msg.text}
        </div>
      )}

      <div style={{ overflowX: 'auto', marginBottom: 16 }}>
        <table className="data-table" style={{ width: '100%', minWidth: 440 }}>
          <thead>
            <tr>
              <th>Notification Type</th>
              <th style={{ textAlign: 'center' }}>In-App</th>
              <th style={{ textAlign: 'center' }}>Email</th>
            </tr>
          </thead>
          <tbody>
            {NOTIF_ITEMS.map(item => (
              <tr key={item.key} style={{ borderBottom: '1px solid var(--adm-border)', fontSize: 13 }}>
                <td style={{ padding: '10px 8px' }}>{item.label}</td>
                <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                  <button type="button" className={`apc-switch ${matrix[item.key].inApp ? 'on' : ''}`} onClick={() => toggle(item.key, 'inApp')} aria-label={`In-app ${item.label}`}>
                    <span className="apc-switch-knob" />
                  </button>
                </td>
                <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                  <button type="button" className={`apc-switch ${matrix[item.key].email ? 'on' : ''}`} onClick={() => toggle(item.key, 'email')} aria-label={`Email ${item.label}`}>
                    <span className="apc-switch-knob" />
                  </button>
                </td>
              </tr>
            ))}
            <tr style={{ fontSize: 13 }}>
              <td style={{ padding: '10px 8px', fontWeight: 600 }}>Critical Security Alerts</td>
              <td style={{ padding: '10px 8px', textAlign: 'center' }}><span className="adm-delta up">Always On</span></td>
              <td style={{ padding: '10px 8px', textAlign: 'center' }}><span className="adm-delta up">Always On</span></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="apc-form-grid" style={{ marginBottom: 16 }}>
        <div className="apc-field">
          <label className="apc-label">Digest Frequency</label>
          <select className="apc-select" value={frequency} onChange={e => setFrequency(e.target.value)}>
            <option value="instant">Instant</option>
            <option value="daily">Daily Summary</option>
            <option value="weekly">Weekly Summary</option>
          </select>
        </div>
        <div className="apc-row-item" style={{ alignSelf: 'end', minHeight: 40 }}>
          <span>Notification Sound</span>
          <button type="button" className={`apc-switch ${sound ? 'on' : ''}`} onClick={() => setSound(s => !s)} aria-label="Toggle notification sound">
            <span className="apc-switch-knob" />
          </button>
        </div>
      </div>

      <button type="button" className="btn btn-sm btn-primary" onClick={handleSave} disabled={saving}>
        <FiSave size={13} /> {saving ? 'Saving...' : 'Save Preferences'}
      </button>
    </section>
  );
}
