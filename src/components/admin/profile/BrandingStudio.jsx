import { useState } from 'react';
import { FiAward, FiCheckCircle, FiDroplet, FiRotateCcw, FiSave } from 'react-icons/fi';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

const COLOR_PRESETS = ['#2563eb', '#4f46e5', '#059669', '#0891b2', '#d97706', '#e11d48'];

export default function BrandingStudio({ user, userData, institute, updateInstitute }) {
  const buildInit = () => ({
    accentColor: institute?.accentColor || '#2563eb',
    secondaryColor: institute?.secondaryColor || '#1e293b',
    displayName: institute?.displayName || institute?.name || 'Z Typers Academy',
    logoUrl: institute?.logoUrl || '',
    signatoryName: institute?.signatoryName || userData?.name || '',
    signatoryDesignation: institute?.signatoryDesignation || 'Director / Administrator',
    signatureUrl: institute?.signatureUrl || '',
  });

  const [initial, setInitial] = useState(buildInit);
  const [form, setForm] = useState(initial);
  const [previewMode, setPreviewMode] = useState('certificate'); // certificate | event | report
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const isDirty = JSON.stringify(form) !== JSON.stringify(initial);
  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      await updateInstitute({
        accentColor: form.accentColor,
        secondaryColor: form.secondaryColor,
        displayName: form.displayName.trim(),
        logoUrl: form.logoUrl.trim(),
        signatoryName: form.signatoryName.trim(),
        signatoryDesignation: form.signatoryDesignation.trim(),
        signatureUrl: form.signatureUrl.trim(),
        brandingUpdatedAt: new Date().toISOString(),
      });
      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.INSTITUTE_SETTINGS_CHANGED,
        category: AUDIT_CATEGORIES.SETTINGS,
        targetType: 'branding',
        targetId: userData?.instituteId || '',
        severity: AUDIT_SEVERITY.LOW,
        metadata: { summary: 'Institute branding updated', accentColor: form.accentColor },
      });
      setInitial(form);
      setMsg({ type: 'success', text: 'Branding saved! Applies to new certificates, reports, and events.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save branding.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setForm({
      ...form,
      accentColor: '#2563eb',
      secondaryColor: '#1e293b',
    });
  };

  return (
    <form onSubmit={handleSave}>
      <div className="apc-two-col">
        {/* Controls */}
        <section className="apc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 14 }}>
            <div>
              <h2 className="apc-card-title">
                <FiDroplet size={16} style={{ color: form.accentColor }} /> Branding Studio
              </h2>
              <p className="apc-card-sub" style={{ marginBottom: 0 }}>
                Previously issued certificates are never overwritten.
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleReset}>
              <FiRotateCcw size={12} /> Reset Colors
            </button>
          </div>

          {msg.text && (
            <div className={`apc-msg ${msg.type}`}>
              <FiCheckCircle size={14} /> {msg.text}
            </div>
          )}

          <div className="apc-field" style={{ marginBottom: 12 }}>
            <label className="apc-label">Platform Display Name</label>
            <input className="apc-input" value={form.displayName} onChange={e => update('displayName', e.target.value)} />
          </div>

          <div className="apc-form-grid" style={{ marginBottom: 12 }}>
            <div className="apc-field">
              <label className="apc-label">Primary Brand Color</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={form.accentColor} onChange={e => update('accentColor', e.target.value)} style={{ width: 40, height: 38, padding: 2, borderRadius: 8, border: '1px solid var(--adm-border)', cursor: 'pointer' }} />
                <input className="apc-input" value={form.accentColor} onChange={e => update('accentColor', e.target.value)} />
              </div>
            </div>
            <div className="apc-field">
              <label className="apc-label">Secondary Color</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="color" value={form.secondaryColor} onChange={e => update('secondaryColor', e.target.value)} style={{ width: 40, height: 38, padding: 2, borderRadius: 8, border: '1px solid var(--adm-border)', cursor: 'pointer' }} />
                <input className="apc-input" value={form.secondaryColor} onChange={e => update('secondaryColor', e.target.value)} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
            {COLOR_PRESETS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => update('accentColor', c)}
                aria-label={`Use color ${c}`}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 7,
                  background: c,
                  border: form.accentColor === c ? '2px solid var(--adm-text)' : '2px solid transparent',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>

          <div className="apc-field" style={{ marginBottom: 12 }}>
            <label className="apc-label">Institute Logo URL</label>
            <input className="apc-input" value={form.logoUrl} onChange={e => update('logoUrl', e.target.value)} placeholder="https://.../logo.png" />
          </div>

          <div className="apc-form-grid">
            <div className="apc-field">
              <label className="apc-label">Authorized Signatory Name</label>
              <input className="apc-input" value={form.signatoryName} onChange={e => update('signatoryName', e.target.value)} placeholder="e.g. Dr. A. Sharma" />
            </div>
            <div className="apc-field">
              <label className="apc-label">Designation</label>
              <input className="apc-input" value={form.signatoryDesignation} onChange={e => update('signatoryDesignation', e.target.value)} placeholder="Director" />
            </div>
          </div>
        </section>

        {/* Live Preview */}
        <section className="apc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <h2 className="apc-card-title" style={{ margin: 0 }}>Live Preview</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              {['certificate', 'event', 'report'].map(m => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPreviewMode(m)}
                  className={`btn btn-sm ${previewMode === m ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ textTransform: 'capitalize', padding: '5px 10px', fontSize: 11.5 }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {previewMode === 'certificate' && (
            <div style={{ border: `2px solid ${form.accentColor}`, borderRadius: 12, padding: 22, background: 'var(--adm-surface-alt)', textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 42, height: 42, borderRadius: 10, background: form.accentColor, color: '#fff', marginBottom: 8 }}>
                {form.logoUrl ? <img src={form.logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10 }} /> : <FiAward size={20} />}
              </div>
              <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: form.accentColor, fontWeight: 700 }}>
                Certificate of Achievement
              </div>
              <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>{form.displayName || 'Your Institute'}</div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-secondary)', margin: '10px 0 18px' }}>
                Awarded for outstanding typing speed and accuracy.
              </div>
              <div style={{ borderTop: '1px solid var(--adm-border)', paddingTop: 10, display: 'inline-block', minWidth: 160 }}>
                <div style={{ fontSize: 12.5, fontWeight: 700 }}>{form.signatoryName || 'Authorized Signatory'}</div>
                <div style={{ fontSize: 10.5, color: 'var(--adm-text-secondary)' }}>{form.signatoryDesignation}</div>
              </div>
            </div>
          )}

          {previewMode === 'event' && (
            <div style={{ borderRadius: 12, overflow: 'hidden', border: '1px solid var(--adm-border)' }}>
              <div style={{ padding: 20, background: `linear-gradient(120deg, ${form.secondaryColor}, ${form.accentColor})`, color: '#fff' }}>
                <div style={{ fontSize: 11, opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{form.displayName}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>Annual Speed Typing Championship</div>
                <div style={{ fontSize: 12, opacity: 0.9, marginTop: 4 }}>Public event registration header preview</div>
              </div>
              <div style={{ padding: 14, background: 'var(--adm-surface-alt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--adm-text-secondary)' }}>Hosted by {form.displayName}</span>
                <span style={{ padding: '5px 12px', borderRadius: 7, background: form.accentColor, color: '#fff', fontSize: 11.5, fontWeight: 600 }}>Register Now</span>
              </div>
            </div>
          )}

          {previewMode === 'report' && (
            <div style={{ border: '1px solid var(--adm-border)', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: 16, borderBottom: `3px solid ${form.accentColor}`, background: 'var(--adm-surface-alt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{form.displayName}</div>
                  <div style={{ fontSize: 11, color: 'var(--adm-text-secondary)' }}>Official Competition Standings Report</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, color: form.accentColor }}>VERIFIED</span>
              </div>
              <div style={{ padding: 14, fontSize: 12, color: 'var(--adm-text-secondary)' }}>
                Report tables, rank badges, and print headers will automatically adopt your brand color.
              </div>
            </div>
          )}
        </section>
      </div>

      {isDirty && (
        <div className="apc-save-bar">
          <span style={{ fontSize: 12.5, color: 'var(--adm-warning)', fontWeight: 600 }}>Unsaved branding changes</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setForm(initial)}>Discard</button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
              <FiSave size={13} /> {saving ? 'Saving...' : 'Save Branding'}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
