import { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { FiCheckCircle, FiSave, FiSliders } from 'react-icons/fi';
import { db } from '../../../lib/firebase';
import { useTheme } from '../../../context/ThemeContext';

export default function ApplicationPrefsTab({ user, userData }) {
  const { isDark, toggleTheme } = useTheme();
  const saved = userData?.preferences?.app || {};
  const [form, setForm] = useState({
    density: saved.density || 'comfortable',
    reducedMotion: Boolean(saved.reducedMotion),
    language: saved.language || 'en',
    dateFormat: saved.dateFormat || 'DD/MM/YYYY',
    defaultRange: saved.defaultRange || '7d',
    pageSize: saved.pageSize || 10,
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await setDoc(doc(db, 'users', user.uid), {
        preferences: {
          ...(userData?.preferences || {}),
          app: { ...form, updatedAt: new Date().toISOString() },
        },
      }, { merge: true });
      try {
        localStorage.setItem('ztypers-admin-density', form.density);
      } catch {
        // Ignore storage errors
      }
      setMsg({ type: 'success', text: 'Application preferences saved!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save preferences.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="apc-card">
      <h2 className="apc-card-title">
        <FiSliders size={16} style={{ color: 'var(--adm-primary)' }} /> Application Preferences
      </h2>
      <p className="apc-card-sub">Customize appearance, localization, and dashboard defaults.</p>

      {msg.text && (
        <div className={`apc-msg ${msg.type}`}>
          <FiCheckCircle size={14} /> {msg.text}
        </div>
      )}

      <div className="apc-row-item" style={{ marginBottom: 14 }}>
        <div>
          <strong>Theme Mode</strong>
          <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>
            Currently using {isDark ? 'Dark' : 'Light'} theme across dashboard and sidebar
          </div>
        </div>
        <button type="button" className="btn btn-sm btn-secondary" onClick={toggleTheme}>
          Switch to {isDark ? 'Light' : 'Dark'}
        </button>
      </div>

      <div className="apc-form-grid" style={{ marginBottom: 16 }}>
        <div className="apc-field">
          <label className="apc-label">Layout Density</label>
          <select className="apc-select" value={form.density} onChange={e => update('density', e.target.value)}>
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </div>
        <div className="apc-field">
          <label className="apc-label">Preferred Language</label>
          <select className="apc-select" value={form.language} onChange={e => update('language', e.target.value)}>
            <option value="en">English</option>
            <option value="hi">Hindi</option>
          </select>
        </div>
        <div className="apc-field">
          <label className="apc-label">Date Format</label>
          <select className="apc-select" value={form.dateFormat} onChange={e => update('dateFormat', e.target.value)}>
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
          </select>
        </div>
        <div className="apc-field">
          <label className="apc-label">Default Dashboard Range</label>
          <select className="apc-select" value={form.defaultRange} onChange={e => update('defaultRange', e.target.value)}>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
          </select>
        </div>
        <div className="apc-field">
          <label className="apc-label">Default Table Page Size</label>
          <select className="apc-select" value={form.pageSize} onChange={e => update('pageSize', Number(e.target.value))}>
            <option value={8}>8 rows</option>
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
          </select>
        </div>
        <div className="apc-row-item" style={{ alignSelf: 'end', minHeight: 40 }}>
          <span>Reduced Motion</span>
          <button type="button" className={`apc-switch ${form.reducedMotion ? 'on' : ''}`} onClick={() => update('reducedMotion', !form.reducedMotion)} aria-label="Toggle reduced motion">
            <span className="apc-switch-knob" />
          </button>
        </div>
      </div>

      <button type="button" className="btn btn-sm btn-primary" onClick={handleSave} disabled={saving}>
        <FiSave size={13} /> {saving ? 'Saving...' : 'Save Application Preferences'}
      </button>
    </section>
  );
}
