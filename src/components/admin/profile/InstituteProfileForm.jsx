import { useState } from 'react';
import { FiCheckCircle, FiCopy, FiGlobe, FiHome, FiSave } from 'react-icons/fi';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

export default function InstituteProfileForm({ user, userData, institute, updateInstitute }) {
  const buildInit = () => ({
    name: institute?.name || '',
    description: institute?.description || '',
    regNumber: institute?.regNumber || '',
    contactEmail: institute?.contactEmail || userData?.email || '',
    contactPhone: institute?.contactPhone || '',
    website: institute?.website || '',
    address: institute?.address || '',
    city: institute?.city || '',
    district: institute?.district || '',
    state: institute?.state || '',
    pinCode: institute?.pinCode || '',
    country: institute?.country || 'India',
    logoUrl: institute?.logoUrl || '',
    coverUrl: institute?.coverUrl || '',
    socialInstagram: institute?.socialInstagram || '',
    socialYoutube: institute?.socialYoutube || '',
    showPublicContact: institute?.showPublicContact !== false,
    showPublicAddress: institute?.showPublicAddress !== false,
  });

  const [initial, setInitial] = useState(buildInit);
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);
  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const publicUrl = `${window.location.origin}/events`;

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(publicUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }).catch(() => {});
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setMsg({ type: 'error', text: 'Institute name is required.' });
      return;
    }
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const payload = {
        ...form,
        name: form.name.trim(),
        updatedAt: new Date().toISOString(),
      };
      await updateInstitute(payload);
      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.INSTITUTE_SETTINGS_CHANGED,
        category: AUDIT_CATEGORIES.SETTINGS,
        targetType: 'institute',
        targetId: userData?.instituteId || '',
        severity: AUDIT_SEVERITY.LOW,
        metadata: { summary: `Institute profile updated (${payload.name})` },
      });
      setInitial(form);
      setMsg({ type: 'success', text: 'Institute profile updated successfully!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to update institute.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <section className="apc-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 className="apc-card-title">
              <FiHome size={16} style={{ color: 'var(--adm-primary)' }} /> Institute Profile
            </h2>
            <p className="apc-card-sub" style={{ marginBottom: 0 }}>
              Institutional identity separated from personal administrator details.
            </p>
          </div>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleCopyLink}>
            {copied ? <FiCheckCircle size={13} style={{ color: 'var(--adm-success)' }} /> : <FiCopy size={13} />}
            {copied ? 'Link Copied' : 'Copy Public Events Link'}
          </button>
        </div>

        {msg.text && (
          <div className={`apc-msg ${msg.type}`}>
            <FiCheckCircle size={14} /> {msg.text}
          </div>
        )}

        <div className="apc-form-grid">
          <div className="apc-field">
            <label className="apc-label">Institute Name *</label>
            <input className="apc-input" value={form.name} onChange={e => update('name', e.target.value)} required placeholder="e.g. Z Typers Academy" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Registration Number (Optional)</label>
            <input className="apc-input" value={form.regNumber} onChange={e => update('regNumber', e.target.value)} placeholder="e.g. REG-2026-001" />
          </div>
          <div className="apc-field full">
            <label className="apc-label">Institute Description</label>
            <textarea className="apc-textarea" value={form.description} onChange={e => update('description', e.target.value)} placeholder="Short description of your institute..." />
          </div>
          <div className="apc-field">
            <label className="apc-label">Official Email</label>
            <input type="email" className="apc-input" value={form.contactEmail} onChange={e => update('contactEmail', e.target.value)} placeholder="contact@institute.com" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Official Phone</label>
            <input className="apc-input" value={form.contactPhone} onChange={e => update('contactPhone', e.target.value)} placeholder="+91 9876543210" />
          </div>
          <div className="apc-field">
            <label className="apc-label"><FiGlobe size={12} /> Website</label>
            <input className="apc-input" value={form.website} onChange={e => update('website', e.target.value)} placeholder="https://example.com" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Institute Logo URL</label>
            <input className="apc-input" value={form.logoUrl} onChange={e => update('logoUrl', e.target.value)} placeholder="https://.../logo.png" />
          </div>
          <div className="apc-field full">
            <label className="apc-label">Street Address</label>
            <input className="apc-input" value={form.address} onChange={e => update('address', e.target.value)} placeholder="Building / Street / Area" />
          </div>
          <div className="apc-field">
            <label className="apc-label">City</label>
            <input className="apc-input" value={form.city} onChange={e => update('city', e.target.value)} placeholder="City" />
          </div>
          <div className="apc-field">
            <label className="apc-label">District</label>
            <input className="apc-input" value={form.district} onChange={e => update('district', e.target.value)} placeholder="District" />
          </div>
          <div className="apc-field">
            <label className="apc-label">State</label>
            <input className="apc-input" value={form.state} onChange={e => update('state', e.target.value)} placeholder="State" />
          </div>
          <div className="apc-field">
            <label className="apc-label">PIN Code</label>
            <input className="apc-input" value={form.pinCode} onChange={e => update('pinCode', e.target.value)} placeholder="e.g. 462001" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Instagram URL</label>
            <input className="apc-input" value={form.socialInstagram} onChange={e => update('socialInstagram', e.target.value)} placeholder="https://instagram.com/..." />
          </div>
          <div className="apc-field">
            <label className="apc-label">YouTube URL</label>
            <input className="apc-input" value={form.socialYoutube} onChange={e => update('socialYoutube', e.target.value)} placeholder="https://youtube.com/..." />
          </div>
        </div>

        {/* Public Visibility Controls */}
        <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--adm-border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700 }}>Public Visibility Controls</div>
          <div className="apc-row-item">
            <span>Show official contact email/phone on public pages</span>
            <button type="button" className={`apc-switch ${form.showPublicContact ? 'on' : ''}`} onClick={() => update('showPublicContact', !form.showPublicContact)} aria-label="Toggle public contact visibility">
              <span className="apc-switch-knob" />
            </button>
          </div>
          <div className="apc-row-item">
            <span>Show institute address on public certificates &amp; events</span>
            <button type="button" className={`apc-switch ${form.showPublicAddress ? 'on' : ''}`} onClick={() => update('showPublicAddress', !form.showPublicAddress)} aria-label="Toggle public address visibility">
              <span className="apc-switch-knob" />
            </button>
          </div>
        </div>
      </section>

      {isDirty && (
        <div className="apc-save-bar">
          <span style={{ fontSize: 12.5, color: 'var(--adm-warning)', fontWeight: 600 }}>Unsaved institute changes</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setForm(initial)}>Discard</button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
              <FiSave size={13} /> {saving ? 'Saving...' : 'Save Institute Profile'}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
