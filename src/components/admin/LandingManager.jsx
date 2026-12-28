import { createPortal } from 'react-dom';
import { useState, useEffect } from 'react';
import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { defaults, parseHome } from '../../lib/homeContent';
import { logAdminAction } from '../../lib/logAdminAction';
import { HomeView } from '../../pages/Landing';

const ref = (id) => doc(db, 'settings', 'home', 'versions', id);
const pretty = (x) => JSON.stringify(x, null, 2);
const publicJson = (c) =>
  pretty({
    ...c,
    reviews: c.reviews.filter((x) => x.approved && x.published),
    announcements: c.announcements.filter((x) => x.published),
  });
export default function LandingManager({ user, userData }) {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const [published, setPublished] = useState('');
  const [previous, setPrevious] = useState('');
  const [message, setMessage] = useState('Loading settings…');
  const [width, setWidth] = useState(1200);
  const [busy, setBusy] = useState(false);
  const [time] = useState(Date.now);
  const dirty = text !== saved;
  useEffect(() => {
    if (!dirty) return;
    function warnOnLink(e) {
      if (
        e.target.closest('a, .apc-tabs-wrap button') &&
        !window.confirm('Leave without saving landing page changes?')
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    document.addEventListener('click', warnOnLink, true);
    return () => document.removeEventListener('click', warnOnLink, true);
  }, [dirty]);
  useEffect(() => {
    let active = true;
    Promise.all(['draft', 'published', 'previous'].map((id) => getDoc(ref(id))))
      .then(([draft, pub, prev]) => {
        if (!active) return;
        const live = pub.data()?.json || pretty(defaults);
        const data = draft.data();
        setPublished(live);
        setPrevious(prev.data()?.json || '');
        setSaved(data?.json || live);
        setText(data?.json || live);
        setMessage(
          data
            ? 'Last edited ' +
                data.updatedAt.toDate().toLocaleString() +
                ' by ' +
                data.by
            : 'Using published content',
        );
      })
      .catch(() =>
        setMessage(
          'Access unavailable. Check site administrator permissions and Firestore rules.',
        ),
      );
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function warn(e) {
      e.preventDefault();
      e.returnValue = '';
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  let content, error;
  try {
    content = parseHome(text);
  } catch (e) {
    error = e.message;
  }
  async function save(mode) {
    setBusy(true);
    try {
      const json = mode === 'discard' ? published : text;
      const live = mode === 'publish' ? publicJson(content) : published;
      parseHome(live);
      await runTransaction(db, async (tx) => {
        const current =
          (await tx.get(ref('published'))).data()?.json || pretty(defaults);
        const draft = (await tx.get(ref('draft'))).data()?.json || current;
        if (current !== published || draft !== saved)
          throw Error('Another editor made changes. Reload before saving.');
        const stamp = { updatedAt: serverTimestamp(), by: user.uid };
        if (mode === 'publish') {
          tx.set(ref('previous'), { ...stamp, json: current });
          tx.set(ref('published'), {
            json: live,
            updatedAt: serverTimestamp(),
          });
        }
        if (mode === 'discard') tx.delete(ref('draft'));
        else tx.set(ref('draft'), { ...stamp, json });
      });
      if (mode === 'publish') {
        setPrevious(published);
        setPublished(live);
      }
      setSaved(json);
      setText(json);
      setMessage(
        {
          draft: 'Draft saved',
          publish: 'Published',
          discard: 'Draft discarded',
        }[mode],
      );
      await logAdminAction({
        user,
        userData,
        action: 'landing_' + mode,
        targetType: 'settings',
        targetId: 'home',
      });
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(file) {
    if (!file) return;
    try {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 5000000)
        throw Error('Select a JPEG, PNG or WebP under 5 MB.');
      const img = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 600;
      canvas.getContext('2d').drawImage(img, 0, 0, 1200, 600);
      img.close();
      const next = pretty({
        ...content,
        image: canvas.toDataURL('image/webp', 0.78),
      });
      parseHome(next);
      setText(next);
    } catch (e) {
      setMessage(e.message);
    }
  }
  return (
    <section style={{ minWidth: 0, maxWidth: '100%' }}>
      <h2>Landing Page Management</h2>
      <p role="status">{message}</p>
      {saved && (
        <>
          <p>
            Edit the JSON below. Move rows to reorder, remove a section key to
            hide it. Use guest or member in visibility. Publish only approved
            public material.
          </p>
          <label>
            Hero image (2 × 1){' '}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={!content || busy}
              onChange={(e) => upload(e.target.files[0])}
            />
          </label>
          {content && (
            <fieldset disabled={busy} style={{ border: 0, minWidth: 0 }}>
              <details open>
                <summary>Hero and search preview</summary>
                {['label', 'heading', 'intro', 'title', 'description'].map(
                  (k) => (
                    <label key={k} style={{ display: 'block', marginBlock: 8 }}>
                      {k}
                      <input
                        className="input"
                        style={{ width: '100%' }}
                        value={content[k]}
                        maxLength={1000}
                        onChange={(e) =>
                          setText(pretty({ ...content, [k]: e.target.value }))
                        }
                      />
                    </label>
                  ),
                )}
                {content.image && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setText(pretty({ ...content, image: '' }))}
                  >
                    Use default illustration
                  </button>
                )}
              </details>
              <details>
                <summary>Section order and visibility</summary>
                {[
                  ...content.sections,
                  ...defaults.sections.filter(
                    (k) => !content.sections.includes(k),
                  ),
                ].map((key, i) => {
                  const enabled = content.sections.includes(key);
                  function move(step) {
                    const sections = content.sections.slice();
                    sections.splice(i, 1);
                    sections.splice(i + step, 0, key);
                    setText(pretty({ ...content, sections }));
                  }
                  return (
                    <div key={key} className="zt-row" style={{ padding: 8 }}>
                      <label>
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={() =>
                            setText(
                              pretty({
                                ...content,
                                sections: enabled
                                  ? content.sections.filter((x) => x !== key)
                                  : [...content.sections, key],
                              }),
                            )
                          }
                        />{' '}
                        {key}
                      </label>
                      {enabled && (
                        <>
                          <button
                            type="button"
                            aria-label={'Move ' + key + ' up'}
                            disabled={!i}
                            onClick={() => move(-1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            aria-label={'Move ' + key + ' down'}
                            disabled={i === content.sections.length - 1}
                            onClick={() => move(1)}
                          >
                            ↓
                          </button>
                          <select
                            aria-label={key + ' audience'}
                            value={content.visibility[key] || ''}
                            onChange={(e) =>
                              setText(
                                pretty({
                                  ...content,
                                  visibility: {
                                    ...content.visibility,
                                    [key]: e.target.value,
                                  },
                                }),
                              )
                            }
                          >
                            <option value="">Everyone</option>
                            <option value="guest">Guests</option>
                            <option value="member">Signed in</option>
                          </select>
                        </>
                      )}
                    </div>
                  );
                })}
              </details>
              {['reviews', 'announcements'].map((group) => (
                <details key={group}>
                  <summary>{group}</summary>
                  {content[group].map((item, i) => {
                    function change(next) {
                      const rows = content[group].slice();
                      if (next) rows[i] = next;
                      else rows.splice(i, 1);
                      setText(pretty({ ...content, [group]: rows }));
                    }
                    return (
                      <fieldset key={i} style={{ minWidth: 0, padding: 10 }}>
                        {Object.entries(item).map(([k, value]) => (
                          <label key={k} style={{ display: 'block' }}>
                            {k}{' '}
                            {typeof value === 'boolean' ? (
                              <input
                                type="checkbox"
                                checked={value}
                                onChange={(e) =>
                                  change({ ...item, [k]: e.target.checked })
                                }
                              />
                            ) : (
                              <input
                                value={value}
                                maxLength={1000}
                                onChange={(e) =>
                                  change({ ...item, [k]: e.target.value })
                                }
                              />
                            )}
                          </label>
                        ))}
                        <button type="button" onClick={() => change(null)}>
                          Remove
                        </button>
                      </fieldset>
                    );
                  })}
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      setText(
                        pretty({
                          ...content,
                          [group]: [
                            ...content[group],
                            group === 'reviews'
                              ? {
                                  name: '',
                                  role: '',
                                  quote: '',
                                  approved: false,
                                  published: false,
                                }
                              : {
                                  text: '',
                                  icon: '',
                                  action: 'Events',
                                  to: '/events',
                                  start: new Date().toISOString(),
                                  end: new Date(
                                    Date.now() + 86400000,
                                  ).toISOString(),
                                  published: false,
                                },
                          ],
                        }),
                      )
                    }
                  >
                    Add entry
                  </button>
                </details>
              ))}
            </fieldset>
          )}
          <details open={Boolean(error)}>
            <summary>Advanced content JSON</summary>
            <textarea
              aria-label="Landing content JSON"
              disabled={busy}
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={{ width: '100%', height: 360, fontFamily: 'monospace' }}
            />
          </details>
          <p>{error || (dirty ? 'Unsaved changes' : 'Saved')}</p>
          <div className="zt-row">
            {['draft', 'publish', 'discard'].map((key) => (
              <button
                className="btn btn-primary"
                key={key}
                disabled={busy || (!content && key !== 'discard')}
                onClick={() => save(key)}
              >
                {
                  {
                    draft: 'Save draft',
                    publish: 'Publish',
                    discard: 'Discard draft',
                  }[key]
                }
              </button>
            ))}
            {previous && (
              <button
                className="btn"
                disabled={busy}
                onClick={() => setText(previous)}
              >
                Restore previous into editor
              </button>
            )}
          </div>
          <h3>Live preview</h3>
          <select
            aria-label="Preview size"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          >
            <option value="1200">Desktop</option>
            <option value="768">Tablet</option>
            <option value="375">Mobile</option>
          </select>
          {content && (
            <div style={{ overflow: 'auto', maxHeight: 640 }}>
              <Preview content={content} width={width} time={time} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
function Preview({ content, width, time }) {
  const [root, setRoot] = useState(null);
  return (
    <>
      <iframe
        title="Landing preview"
        style={{ width, height: 620, border: 0 }}
        onLoad={(e) => {
          const frame = e.currentTarget.contentDocument;
          document
            .querySelectorAll('style,link[rel="stylesheet"]')
            .forEach((el) => frame.head.appendChild(el.cloneNode(true)));
          frame.documentElement.dataset.theme =
            document.documentElement.dataset.theme;
          frame.body.inert = true;
          setRoot(frame.body);
        }}
        srcDoc="<!DOCTYPE html><html><head></head><body></body></html>"
      />
      {root &&
        createPortal(<HomeView content={content} time={time} preview />, root)}
    </>
  );
}
