import { useEffect, useState } from 'react';
import {
  FiAlertCircle,
  FiArrowDown,
  FiArrowUp,
  FiCheckCircle,
  FiCode,
  FiCompass,
  FiExternalLink,
  FiEye,
  FiGlobe,
  FiLayers,
  FiLayout,
  FiMail,
  FiMenu,
  FiPlus,
  FiRotateCcw,
  FiSave,
  FiSend,
  FiTarget,
  FiTrash2,
  FiUpload,
  FiUser,
} from 'react-icons/fi';
import {
  compressImageFile,
  discardDeveloperProfileDraft,
  fetchDeveloperInquiries,
  fetchDeveloperProfileDraft,
  mergeWithDefaults,
  PROJECT_STATUSES,
  publishDeveloperProfile,
  saveDeveloperProfileDraft,
  SOCIAL_PLATFORM_META,
} from '../../../lib/developerProfileService';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../../lib/auditLogger';
import { logAdminAction } from '../../../lib/logAdminAction';

const SUB_TABS = [
  { id: 'hero', label: 'Hero & Story', icon: FiUser },
  { id: 'skills', label: 'Skills', icon: FiCode },
  { id: 'projects', label: 'Projects', icon: FiLayers },
  { id: 'journey', label: 'Journey & SBCI', icon: FiCompass },
  { id: 'vision', label: 'Vision & Socials', icon: FiTarget },
  { id: 'contact', label: 'Contact & SEO', icon: FiMail },
  { id: 'layout', label: 'Layout & Order', icon: FiLayout },
  { id: 'inquiries', label: 'Inquiries', icon: FiGlobe },
];

export default function DeveloperProfileSettings({ user, userData }) {
  const [subTab, setSubTab] = useState('hero');
  const [form, setForm] = useState(() => mergeWithDefaults(null));
  const [baseline, setBaseline] = useState(() => mergeWithDefaults(null));
  const [previousPublished, setPreviousPublished] = useState(null);
  const [hasUnpublished, setHasUnpublished] = useState(false);
  const [publishedAt, setPublishedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [dragIdx, setDragIdx] = useState(null);
  const [inquiries, setInquiries] = useState([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);

  const isDirty = JSON.stringify(form) !== JSON.stringify(baseline);

  useEffect(() => {
    let active = true;
    fetchDeveloperProfileDraft()
      .then((res) => {
        if (!active) return;
        setForm(res.draft);
        setBaseline(res.draft);
        setPreviousPublished(res.previousPublished);
        setHasUnpublished(res.hasUnpublishedDraft);
        setPublishedAt(res.publishedAt);
      })
      .catch(() => {
        if (!active) return;
        setMsg({ type: 'error', text: 'Could not load saved developer profile from Firestore. Showing defaults.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (subTab !== 'inquiries') return;
    let active = true;
    setInquiriesLoading(true);
    fetchDeveloperInquiries(50)
      .then((list) => { if (active) setInquiries(list); })
      .catch(() => { if (active) setInquiries([]); })
      .finally(() => { if (active) setInquiriesLoading(false); });
    return () => { active = false; };
  }, [subTab]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const setNested = (group, key, value) =>
    setForm((prev) => ({ ...prev, [group]: { ...(prev[group] || {}), [key]: value } }));

  const handleImageUpload = async (file, onDone) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      onDone(dataUrl);
      setMsg({ type: 'success', text: 'Image compressed and attached. Save draft or publish to apply.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Image upload failed.' });
    }
  };

  const handleSaveDraft = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      await saveDeveloperProfileDraft(form, user?.email || '');
      setBaseline(form);
      setHasUnpublished(true);
      setMsg({ type: 'success', text: 'Draft saved! Use Live Preview to review before publishing.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to save draft.' });
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async () => {
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const res = await publishDeveloperProfile(form, user?.email || '');
      setBaseline(form);
      setHasUnpublished(false);
      setPublishedAt(res.publishedAt);
      setPreviousPublished(res.previousPublished);
      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.INSTITUTE_SETTINGS_CHANGED,
        category: AUDIT_CATEGORIES.SETTINGS,
        targetType: 'developer_profile',
        targetId: 'developer_profile_public',
        severity: AUDIT_SEVERITY.LOW,
        metadata: { summary: 'Published About the Developer page' },
      });
      setMsg({ type: 'success', text: 'Published live! Public /about-developer page is now updated.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to publish changes.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDiscard = async () => {
    if (!window.confirm('Discard all unpublished changes and revert to the published version?')) return;
    setBusy(true);
    setMsg({ type: '', text: '' });
    try {
      const reverted = await discardDeveloperProfileDraft(user?.email || '');
      setForm(reverted);
      setBaseline(reverted);
      setHasUnpublished(false);
      setMsg({ type: 'success', text: 'Draft discarded and reverted to published content.' });
    } catch (err) {
      setMsg({ type: 'error', text: err?.message || 'Failed to discard draft.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRestorePrevious = () => {
    if (!previousPublished) return;
    if (!window.confirm('Load the previously published snapshot into the editor? You can review and publish it when ready.')) return;
    setForm(mergeWithDefaults(previousPublished));
    setMsg({ type: 'success', text: 'Previously published content loaded into the editor. Save draft or Publish to apply.' });
  };

  // Drag-and-drop section reordering
  const moveSection = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= form.sectionOrder.length || fromIdx === toIdx) return;
    const next = [...form.sectionOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setField('sectionOrder', next);
  };

  if (loading) {
    return (
      <div className="apc-card" style={{ textAlign: 'center', padding: 36 }}>
        Loading developer page settings...
      </div>
    );
  }

  return (
    <div>
      {/* Top Action Bar */}
      <div className="apc-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 className="apc-card-title">
              <FiUser size={16} /> About the Developer CMS
            </h2>
            <p className="apc-card-sub" style={{ marginBottom: 0 }}>
              {hasUnpublished ? 'Unpublished draft changes ready to preview.' : 'Draft matches published page.'}
              {publishedAt ? ` Last published: ${new Date(publishedAt).toLocaleString()}` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <a
              href="/about-developer?preview=draft"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <FiEye size={13} /> Preview Draft
            </a>
            <a
              href="/about-developer"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <FiExternalLink size={13} /> Open Live
            </a>
            {previousPublished && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleRestorePrevious} disabled={busy}>
                <FiRotateCcw size={13} /> Restore Previous
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDiscard} disabled={busy || (!hasUnpublished && !isDirty)}>
              Discard
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSaveDraft} disabled={busy}>
              <FiSave size={13} /> Save Draft
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handlePublish} disabled={busy}>
              <FiSend size={13} /> Publish Live
            </button>
          </div>
        </div>

        {msg.text && (
          <div className={`apc-msg ${msg.type}`} style={{ marginTop: 12, marginBottom: 0 }}>
            {msg.type === 'error' ? <FiAlertCircle size={14} /> : <FiCheckCircle size={14} />}
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Sub-navigation tabs */}
      <div className="apc-tabs-wrap" style={{ marginBottom: 16 }}>
        {SUB_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`apc-tab ${subTab === t.id ? 'active' : ''}`}
            >
              <Icon size={13} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* === HERO & STORY === */}
      {subTab === 'hero' && (
        <div className="apc-two-col">
          <section className="apc-card">
            <h3 className="apc-card-title" style={{ marginBottom: 12 }}>Hero Information</h3>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Developer Name</label>
              <input className="apc-input" value={form.name} onChange={(e) => setField('name', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Professional Title</label>
              <input className="apc-input" value={form.title} onChange={(e) => setField('title', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Hero Introduction</label>
              <textarea className="apc-input" rows={4} value={form.heroIntro} onChange={(e) => setField('heroIntro', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Profile Photo URL (leave blank to use default uploaded photo)</label>
              <input className="apc-input" placeholder="https://..." value={form.photoUrl} onChange={(e) => setField('photoUrl', e.target.value)} />
              <label className="btn btn-secondary btn-sm" style={{ marginTop: 6, width: 'fit-content', cursor: 'pointer' }}>
                <FiUpload size={13} /> Upload &amp; Compress Photo
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setField('photoUrl', url))}
                />
              </label>
            </div>
            <div className="apc-form-grid">
              <div className="apc-field">
                <label className="apc-label">Verified Experience (optional)</label>
                <input className="apc-input" placeholder="Hidden if empty" value={form.experienceYears || ''} onChange={(e) => setField('experienceYears', e.target.value)} />
              </div>
              <div className="apc-field">
                <label className="apc-label">Educational Initiatives (optional)</label>
                <input className="apc-input" placeholder="Hidden if empty" value={form.educationalInitiatives || ''} onChange={(e) => setField('educationalInitiatives', e.target.value)} />
              </div>
            </div>
          </section>

          <section className="apc-card">
            <h3 className="apc-card-title" style={{ marginBottom: 12 }}>My Story &amp; Philosophy</h3>
            {(form.storyParagraphs || []).map((para, idx) => (
              <div key={idx} className="apc-field" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="apc-label">Paragraph {idx + 1}</label>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ color: 'var(--adm-error)', padding: 4 }}
                    onClick={() => setField('storyParagraphs', form.storyParagraphs.filter((_, i) => i !== idx))}
                    aria-label={`Remove paragraph ${idx + 1}`}
                  >
                    <FiTrash2 size={13} />
                  </button>
                </div>
                <textarea
                  className="apc-input"
                  rows={3}
                  value={para}
                  onChange={(e) => {
                    const next = [...form.storyParagraphs];
                    next[idx] = e.target.value;
                    setField('storyParagraphs', next);
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginBottom: 14 }}
              onClick={() => setField('storyParagraphs', [...(form.storyParagraphs || []), ''])}
            >
              <FiPlus size={13} /> Add Paragraph
            </button>
            <div className="apc-field">
              <label className="apc-label">Developer Philosophy Quote</label>
              <input className="apc-input" value={form.philosophy} onChange={(e) => setField('philosophy', e.target.value)} />
            </div>
          </section>
        </div>
      )}

      {/* === SKILLS === */}
      {subTab === 'skills' && (
        <section className="apc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 className="apc-card-title">Skills &amp; Categories</h3>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setField('skillCategories', [
                ...(form.skillCategories || []),
                { id: `cat_${Date.now()}`, title: 'New Category', skills: [] },
              ])}
            >
              <FiPlus size={13} /> Add Category
            </button>
          </div>
          {(form.skillCategories || []).map((cat, cIdx) => (
            <div key={cat.id || cIdx} style={{ border: '1px solid var(--adm-border)', borderRadius: 12, padding: 14, marginBottom: 12 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
                <input
                  className="apc-input"
                  value={cat.title}
                  onChange={(e) => {
                    const next = [...form.skillCategories];
                    next[cIdx] = { ...cat, title: e.target.value };
                    setField('skillCategories', next);
                  }}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ color: 'var(--adm-error)' }}
                  onClick={() => setField('skillCategories', form.skillCategories.filter((_, i) => i !== cIdx))}
                >
                  <FiTrash2 size={13} />
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                {(cat.skills || []).map((s, sIdx) => (
                  <div key={sIdx} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--adm-surface-alt)', border: '1px solid var(--adm-border)', borderRadius: 8, padding: '4px 8px' }}>
                    <input
                      style={{ border: 'none', background: 'transparent', color: 'inherit', width: 120, fontSize: 12.5, outline: 'none' }}
                      value={s.name}
                      onChange={(e) => {
                        const next = [...form.skillCategories];
                        const skills = [...cat.skills];
                        skills[sIdx] = { ...s, name: e.target.value };
                        next[cIdx] = { ...cat, skills };
                        setField('skillCategories', next);
                      }}
                    />
                    <button
                      type="button"
                      style={{ border: 'none', background: 'none', color: 'var(--adm-error)', cursor: 'pointer' }}
                      onClick={() => {
                        const next = [...form.skillCategories];
                        next[cIdx] = { ...cat, skills: cat.skills.filter((_, i) => i !== sIdx) };
                        setField('skillCategories', next);
                      }}
                      aria-label={`Remove ${s.name}`}
                    >
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const next = [...form.skillCategories];
                  next[cIdx] = { ...cat, skills: [...(cat.skills || []), { name: 'New Skill', icon: 'code' }] };
                  setField('skillCategories', next);
                }}
              >
                <FiPlus size={12} /> Add Skill
              </button>
            </div>
          ))}
        </section>
      )}

      {/* === PROJECTS === */}
      {subTab === 'projects' && (
        <section className="apc-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 className="apc-card-title">Projects &amp; Products ({(form.projects || []).length})</h3>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setField('projects', [
                ...(form.projects || []),
                {
                  id: `proj_${Date.now()}`,
                  name: 'New Project',
                  category: 'Software',
                  status: 'In Development',
                  shortDescription: '',
                  overview: '',
                  objective: '',
                  features: [],
                  techStack: [],
                  websiteUrl: '',
                  logoUrl: '',
                  icon: 'code',
                  tone: 'blue',
                  screenshots: [],
                  releaseInfo: '',
                },
              ])}
            >
              <FiPlus size={13} /> Add Project
            </button>
          </div>
          {(form.projects || []).map((proj, pIdx) => {
            const updateProj = (patch) => {
              const next = [...form.projects];
              next[pIdx] = { ...proj, ...patch };
              setField('projects', next);
            };
            return (
              <div key={proj.id || pIdx} style={{ border: '1px solid var(--adm-border)', borderRadius: 12, padding: 14, marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ fontSize: 14 }}>{proj.name || `Project ${pIdx + 1}`}</strong>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--adm-error)' }}
                    onClick={() => setField('projects', form.projects.filter((_, i) => i !== pIdx))}
                  >
                    <FiTrash2 size={13} /> Remove
                  </button>
                </div>
                <div className="apc-form-grid" style={{ marginBottom: 10 }}>
                  <div className="apc-field">
                    <label className="apc-label">Project Name</label>
                    <input className="apc-input" value={proj.name} onChange={(e) => updateProj({ name: e.target.value })} />
                  </div>
                  <div className="apc-field">
                    <label className="apc-label">Category</label>
                    <input className="apc-input" value={proj.category} onChange={(e) => updateProj({ category: e.target.value })} />
                  </div>
                  <div className="apc-field">
                    <label className="apc-label">Status</label>
                    <select className="apc-input" value={proj.status} onChange={(e) => updateProj({ status: e.target.value })}>
                      {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="apc-field">
                    <label className="apc-label">Verified Website URL (optional)</label>
                    <input className="apc-input" placeholder="https://..." value={proj.websiteUrl || ''} onChange={(e) => updateProj({ websiteUrl: e.target.value })} />
                  </div>
                </div>
                <div className="apc-field" style={{ marginBottom: 10 }}>
                  <label className="apc-label">Short Description</label>
                  <textarea className="apc-input" rows={2} value={proj.shortDescription} onChange={(e) => updateProj({ shortDescription: e.target.value })} />
                </div>
                <div className="apc-form-grid" style={{ marginBottom: 10 }}>
                  <div className="apc-field">
                    <label className="apc-label">Tech Stack (comma-separated)</label>
                    <input
                      className="apc-input"
                      value={(proj.techStack || []).join(', ')}
                      onChange={(e) => updateProj({ techStack: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })}
                    />
                  </div>
                  <div className="apc-field">
                    <label className="apc-label">Logo URL or Upload</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input className="apc-input" placeholder="https://..." value={proj.logoUrl || ''} onChange={(e) => updateProj({ logoUrl: e.target.value })} />
                      <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', flexShrink: 0 }}>
                        <FiUpload size={13} />
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => updateProj({ logoUrl: url }))}
                        />
                      </label>
                    </div>
                  </div>
                </div>
                <div className="apc-field">
                  <label className="apc-label">Key Features (one per line)</label>
                  <textarea
                    className="apc-input"
                    rows={3}
                    value={(proj.features || []).join('\n')}
                    onChange={(e) => updateProj({ features: e.target.value.split('\n').map((f) => f.trim()).filter(Boolean) })}
                  />
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* === JOURNEY & SBCI === */}
      {subTab === 'journey' && (
        <div className="apc-two-col">
          <section className="apc-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 className="apc-card-title">Education &amp; Milestones</h3>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setField('timeline', [
                  ...(form.timeline || []),
                  { id: `tm_${Date.now()}`, title: '', period: '', organization: '', description: '', url: '' },
                ])}
              >
                <FiPlus size={13} /> Add Entry
              </button>
            </div>
            {(form.timeline || []).map((item, idx) => {
              const updateItem = (patch) => {
                const next = [...form.timeline];
                next[idx] = { ...item, ...patch };
                setField('timeline', next);
              };
              return (
                <div key={item.id || idx} style={{ border: '1px solid var(--adm-border)', borderRadius: 10, padding: 12, marginBottom: 10 }}>
                  <div className="apc-form-grid" style={{ marginBottom: 8 }}>
                    <input className="apc-input" placeholder="Title" value={item.title} onChange={(e) => updateItem({ title: e.target.value })} />
                    <input className="apc-input" placeholder="Year / Date (optional)" value={item.period || ''} onChange={(e) => updateItem({ period: e.target.value })} />
                  </div>
                  <div className="apc-form-grid" style={{ marginBottom: 8 }}>
                    <input className="apc-input" placeholder="Organization" value={item.organization || ''} onChange={(e) => updateItem({ organization: e.target.value })} />
                    <input className="apc-input" placeholder="External Link (optional)" value={item.url || ''} onChange={(e) => updateItem({ url: e.target.value })} />
                  </div>
                  <textarea className="apc-input" rows={2} placeholder="Description" value={item.description || ''} onChange={(e) => updateItem({ description: e.target.value })} />
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ color: 'var(--adm-error)', marginTop: 6 }}
                    onClick={() => setField('timeline', form.timeline.filter((_, i) => i !== idx))}
                  >
                    <FiTrash2 size={12} /> Remove
                  </button>
                </div>
              );
            })}
          </section>

          <section className="apc-card">
            <h3 className="apc-card-title" style={{ marginBottom: 12 }}>SBCI Computer Institute</h3>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Institute Name</label>
              <input className="apc-input" value={form.sbci?.name || ''} onChange={(e) => setNested('sbci', 'name', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Description</label>
              <textarea className="apc-input" rows={3} value={form.sbci?.description || ''} onChange={(e) => setNested('sbci', 'description', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Website URL</label>
              <input className="apc-input" value={form.sbci?.websiteUrl || ''} onChange={(e) => setNested('sbci', 'websiteUrl', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Institute Logo URL or Upload</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input className="apc-input" placeholder="https://..." value={form.sbci?.logoUrl || ''} onChange={(e) => setNested('sbci', 'logoUrl', e.target.value)} />
                <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', flexShrink: 0 }}>
                  <FiUpload size={13} />
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) => handleImageUpload(e.target.files?.[0], (url) => setNested('sbci', 'logoUrl', url))}
                  />
                </label>
              </div>
            </div>
            <div className="apc-field">
              <label className="apc-label">Courses (comma-separated)</label>
              <input
                className="apc-input"
                value={(form.sbci?.courses || []).join(', ')}
                onChange={(e) => setNested('sbci', 'courses', e.target.value.split(',').map((c) => c.trim()).filter(Boolean))}
              />
            </div>
          </section>
        </div>
      )}

      {/* === VISION & SOCIALS === */}
      {subTab === 'vision' && (
        <div className="apc-two-col">
          <section className="apc-card">
            <h3 className="apc-card-title" style={{ marginBottom: 12 }}>Social Links (leave blank to hide)</h3>
            {SOCIAL_PLATFORM_META.map((item) => (
              <div key={item.key} className="apc-field" style={{ marginBottom: 10 }}>
                <label className="apc-label">{item.label}</label>
                <input
                  className="apc-input"
                  placeholder={item.placeholder}
                  value={form.socialLinks?.[item.key] || ''}
                  onChange={(e) => setNested('socialLinks', item.key, e.target.value)}
                />
              </div>
            ))}
          </section>

          <section className="apc-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 className="apc-card-title">Vision &amp; Future Goals</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setField('visionGoals', [
                  ...(form.visionGoals || []),
                  { id: `goal_${Date.now()}`, title: 'New Goal', description: '', icon: 'target' },
                ])}
              >
                <FiPlus size={12} /> Add
              </button>
            </div>
            {(form.visionGoals || []).map((goal, idx) => (
              <div key={goal.id || idx} style={{ border: '1px solid var(--adm-border)', borderRadius: 10, padding: 10, marginBottom: 8 }}>
                <input
                  className="apc-input"
                  style={{ marginBottom: 6 }}
                  value={goal.title}
                  onChange={(e) => {
                    const next = [...form.visionGoals];
                    next[idx] = { ...goal, title: e.target.value };
                    setField('visionGoals', next);
                  }}
                />
                <textarea
                  className="apc-input"
                  rows={2}
                  value={goal.description}
                  onChange={(e) => {
                    const next = [...form.visionGoals];
                    next[idx] = { ...goal, description: e.target.value };
                    setField('visionGoals', next);
                  }}
                />
              </div>
            ))}
          </section>
        </div>
      )}

      {/* === CONTACT & SEO === */}
      {subTab === 'contact' && (
        <div className="apc-two-col">
          <section className="apc-card">
            <h3 className="apc-card-title" style={{ marginBottom: 12 }}>Contact Form Configuration</h3>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={form.contactConfig?.enabled !== false}
                onChange={(e) => setNested('contactConfig', 'enabled', e.target.checked)}
              />
              Enable public contact form
            </label>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Heading</label>
              <input className="apc-input" value={form.contactConfig?.heading || ''} onChange={(e) => setNested('contactConfig', 'heading', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Subheading</label>
              <textarea className="apc-input" rows={2} value={form.contactConfig?.subheading || ''} onChange={(e) => setNested('contactConfig', 'subheading', e.target.value)} />
            </div>
            <div className="apc-field">
              <label className="apc-label">Public Contact Email</label>
              <input className="apc-input" value={form.contactConfig?.publicEmail || ''} onChange={(e) => setNested('contactConfig', 'publicEmail', e.target.value)} />
            </div>
          </section>

          <section className="apc-card">
            <h3 className="apc-card-title" style={{ marginBottom: 12 }}>SEO Metadata</h3>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Page Title</label>
              <input className="apc-input" value={form.seo?.title || ''} onChange={(e) => setNested('seo', 'title', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Meta Description</label>
              <textarea className="apc-input" rows={3} value={form.seo?.description || ''} onChange={(e) => setNested('seo', 'description', e.target.value)} />
            </div>
            <div className="apc-field" style={{ marginBottom: 10 }}>
              <label className="apc-label">Canonical Path</label>
              <input className="apc-input" value={form.seo?.canonicalUrl || '/about-developer'} onChange={(e) => setNested('seo', 'canonicalUrl', e.target.value)} />
            </div>
            <div className="apc-field">
              <label className="apc-label">Social Sharing OG Image URL (optional)</label>
              <input className="apc-input" placeholder="https://..." value={form.seo?.ogImage || ''} onChange={(e) => setNested('seo', 'ogImage', e.target.value)} />
            </div>
          </section>
        </div>
      )}

      {/* === SECTION ORDER & VISIBILITY === */}
      {subTab === 'layout' && (
        <section className="apc-card">
          <h3 className="apc-card-title" style={{ marginBottom: 6 }}>Section Display Order &amp; Visibility</h3>
          <p className="apc-card-sub" style={{ marginBottom: 14 }}>
            Drag rows (or use arrows) to reorder sections, and toggle checkboxes to show or hide them on the public page.
          </p>
          {(form.sectionOrder || []).map((sec, idx) => (
            <div
              key={sec.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null) moveSection(dragIdx, idx);
                setDragIdx(null);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                padding: '10px 14px',
                borderRadius: 10,
                border: '1px solid var(--adm-border)',
                background: 'var(--adm-surface-alt)',
                marginBottom: 8,
                cursor: 'grab',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <FiMenu size={14} style={{ opacity: 0.6 }} />
                <input
                  type="checkbox"
                  checked={sec.enabled !== false}
                  onChange={(e) => {
                    const next = [...form.sectionOrder];
                    next[idx] = { ...sec, enabled: e.target.checked };
                    setField('sectionOrder', next);
                  }}
                />
                <strong style={{ fontSize: 13.5 }}>{sec.label}</strong>
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => moveSection(idx, idx - 1)} disabled={idx === 0} aria-label="Move up">
                  <FiArrowUp size={13} />
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => moveSection(idx, idx + 1)} disabled={idx === form.sectionOrder.length - 1} aria-label="Move down">
                  <FiArrowDown size={13} />
                </button>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* === INQUIRIES INBOX === */}
      {subTab === 'inquiries' && (
        <section className="apc-card">
          <h3 className="apc-card-title" style={{ marginBottom: 12 }}>Recent Contact Inquiries</h3>
          {inquiriesLoading ? (
            <p className="apc-card-sub">Loading inquiries...</p>
          ) : inquiries.length === 0 ? (
            <p className="apc-card-sub">No contact inquiries received yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {inquiries.map((inq) => (
                <div key={inq.id} style={{ border: '1px solid var(--adm-border)', borderRadius: 10, padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
                    <strong style={{ fontSize: 13.5 }}>{inq.subject}</strong>
                    <span style={{ fontSize: 11.5, color: 'var(--adm-text-secondary)' }}>{inq.category}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--adm-text-secondary)', marginBottom: 6 }}>
                    {inq.name} &lt;{inq.email}&gt; &middot; {inq.createdAt ? new Date(inq.createdAt).toLocaleString() : ''}
                  </div>
                  <p style={{ fontSize: 13, margin: 0, lineHeight: 1.5 }}>{inq.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
