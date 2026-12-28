import { useRef, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { FiCamera, FiCheckCircle, FiSave, FiTrash2, FiUser } from 'react-icons/fi';
import { auth, db } from '../../../lib/firebase';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

function compressImageToDataUrl(file, maxSize = 256, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export default function PersonalProfileForm({ user, userData }) {
  const fileRef = useRef(null);
  const [initialState, setInitialState] = useState(() => ({
    name: userData?.name || user?.displayName || '',
    displayName: user?.displayName || userData?.name || '',
    username: userData?.username || '',
    phone: userData?.phone || '',
    altPhone: userData?.altPhone || '',
    bio: userData?.bio || '',
    language: userData?.language || 'en',
    timezone: userData?.timezone || 'Asia/Kolkata',
    photoURL: user?.photoURL || userData?.photoURL || '',
  }));

  const [form, setForm] = useState(initialState);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const isDirty = JSON.stringify(form) !== JSON.stringify(initialState);

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMsg({ type: 'error', text: 'Please select a valid PNG, JPG, or WebP image.' });
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMsg({ type: 'error', text: 'Image must be smaller than 4 MB.' });
      return;
    }
    try {
      const compressed = await compressImageToDataUrl(file, 256, 0.82);
      update('photoURL', compressed);
      setMsg({ type: 'info', text: 'Photo compressed and ready. Click Save Changes to apply.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setMsg({ type: 'error', text: 'Full name is required.' });
      return;
    }
    setSaving(true);
    setMsg({ type: '', text: '' });
    try {
      const updates = {
        name: form.name.trim(),
        username: form.username.trim(),
        phone: form.phone.trim(),
        altPhone: form.altPhone.trim(),
        bio: form.bio.trim(),
        language: form.language,
        timezone: form.timezone,
        photoURL: form.photoURL,
        updatedAt: new Date().toISOString(),
      };

      await setDoc(doc(db, 'users', user.uid), updates, { merge: true });
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, {
          displayName: form.displayName.trim() || form.name.trim(),
        }).catch(() => {});
      }

      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.INSTITUTE_SETTINGS_CHANGED,
        category: AUDIT_CATEGORIES.SETTINGS,
        targetType: 'user',
        targetId: user.uid,
        severity: AUDIT_SEVERITY.LOW,
        metadata: { summary: 'Personal profile updated' },
      });

      setInitialState(form);
      setMsg({ type: 'success', text: 'Personal profile saved successfully!' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save profile.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <section className="apc-card">
        <h2 className="apc-card-title">
          <FiUser size={16} style={{ color: 'var(--adm-primary)' }} /> Personal Profile
        </h2>
        <p className="apc-card-sub">Manage your personal administrator identity and contact preferences.</p>

        {msg.text && (
          <div className={`apc-msg ${msg.type}`}>
            <FiCheckCircle size={14} /> {msg.text}
          </div>
        )}

        {/* Photo Upload */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginBottom: 20, padding: 14, borderRadius: 10, background: 'var(--adm-surface-alt)', border: '1px solid var(--adm-border)' }}>
          <div className="apc-avatar-lg">
            {form.photoURL ? (
              <img src={form.photoURL} alt="Profile preview" />
            ) : (
              (form.name || user?.email || 'A')[0].toUpperCase()
            )}
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 3 }}>Profile Photograph</div>
            <div style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)', marginBottom: 10 }}>
              JPG, PNG or WebP (max 4 MB). Automatically resized &amp; compressed for fast loading.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoSelect} hidden />
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => fileRef.current?.click()}>
                <FiCamera size={13} /> Change Photo
              </button>
              {form.photoURL && (
                <button type="button" className="btn btn-sm btn-secondary" style={{ color: 'var(--adm-error)' }} onClick={() => update('photoURL', '')}>
                  <FiTrash2 size={13} /> Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="apc-form-grid">
          <div className="apc-field">
            <label className="apc-label">Full Name *</label>
            <input className="apc-input" value={form.name} onChange={e => update('name', e.target.value)} required placeholder="Your full name" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Display Name</label>
            <input className="apc-input" value={form.displayName} onChange={e => update('displayName', e.target.value)} placeholder="Shown in greeting & logs" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Username</label>
            <input className="apc-input" value={form.username} onChange={e => update('username', e.target.value)} placeholder="e.g. principal_admin" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Account Email (Read-only)</label>
            <input className="apc-input" value={user?.email || ''} disabled />
          </div>
          <div className="apc-field">
            <label className="apc-label">Contact Phone</label>
            <input className="apc-input" value={form.phone} onChange={e => update('phone', e.target.value)} placeholder="+91 9876543210" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Alternate Phone</label>
            <input className="apc-input" value={form.altPhone} onChange={e => update('altPhone', e.target.value)} placeholder="Optional" />
          </div>
          <div className="apc-field">
            <label className="apc-label">Preferred Language</label>
            <select className="apc-select" value={form.language} onChange={e => update('language', e.target.value)}>
              <option value="en">English</option>
              <option value="hi">Hindi</option>
            </select>
          </div>
          <div className="apc-field">
            <label className="apc-label">Timezone</label>
            <select className="apc-select" value={form.timezone} onChange={e => update('timezone', e.target.value)}>
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
            </select>
          </div>
          <div className="apc-field full">
            <label className="apc-label">About / Biography</label>
            <textarea className="apc-textarea" value={form.bio} onChange={e => update('bio', e.target.value)} placeholder="Brief administrator bio..." />
          </div>
        </div>
      </section>

      {isDirty && (
        <div className="apc-save-bar">
          <span style={{ fontSize: 12.5, color: 'var(--adm-warning)', fontWeight: 600 }}>
            You have unsaved changes
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setForm(initialState)}>
              Discard
            </button>
            <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>
              <FiSave size={13} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
