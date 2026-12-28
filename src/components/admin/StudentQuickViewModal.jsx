import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, limit, query, where } from 'firebase/firestore';
import {
  FiArrowRight,
  FiAward,
  FiCalendar,
  FiClock,
  FiLayers,
  FiMail,
  FiPhone,
  FiTarget,
  FiTrendingUp,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { db } from '../../lib/firebase';
import { DashboardSkeleton } from './DashboardStates';

function formatDate(val) {
  if (!val) return '—';
  const d = new Date(val);
  if (!Number.isFinite(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function StudentQuickViewModal({ student, instituteId, onClose }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({
    bestWpm: 0,
    avgWpm: null,
    avgAccuracy: null,
    matchesPlayed: 0,
    sessionsCount: 0,
  });

  useEffect(() => {
    if (!student) return undefined;
    let active = true;

    async function loadStudentHistory() {
      setLoading(true);
      try {
        const sKey = student.studentId || '';
        const docId = student.id || '';

        const requests = [
          instituteId
            ? getDocs(query(collection(db, 'competition_history'), where('instituteId', '==', instituteId), limit(150)))
            : getDocs(query(collection(db, 'competition_history'), limit(100))),
          sKey
            ? getDocs(query(collection(db, 'session_logs'), where('studentId', '==', sKey), limit(40)))
            : Promise.resolve({ docs: [] }),
          sKey
            ? getDoc(doc(db, 'playground_participants', sKey))
            : Promise.resolve(null),
        ];

        const [histSnap, sessSnap, pgSnap] = await Promise.allSettled(requests);
        if (!active) return;

        const attemptList = [];
        const wpmVals = [];
        const accVals = [];

        // Match records from competition_history
        if (histSnap.status === 'fulfilled' && histSnap.value?.docs) {
          histSnap.value.docs.forEach(d => {
            const h = d.data();
            const matchPart = Array.isArray(h.participants)
              ? h.participants.find(p => (sKey && p.studentId === sKey) || (docId && p.id === docId) || (sKey && p.id === sKey))
              : null;
            if (matchPart) {
              const w = Number(matchPart.wpm) || 0;
              const a = Number(matchPart.accuracy);
              if (w > 0) wpmVals.push(w);
              if (Number.isFinite(a) && a >= 0 && a <= 100) accVals.push(a);
              attemptList.push({
                id: `comp_${d.id}`,
                title: h.title || h.competitionTitle || 'Competition Match',
                type: 'Match',
                wpm: w,
                accuracy: Number.isFinite(a) ? Number(a.toFixed(1)) : null,
                rank: matchPart.rank || null,
                date: h.endedAt || h.createdAt || null,
              });
            }
          });
        }

        // Practice / login session logs
        let sessionsCount = 0;
        if (sessSnap.status === 'fulfilled' && sessSnap.value?.docs) {
          sessionsCount = sessSnap.value.docs.length;
          sessSnap.value.docs.forEach(d => {
            const s = d.data();
            const w = Number(s.wpm) || 0;
            const a = Number(s.accuracy);
            if (w > 0) {
              wpmVals.push(w);
              if (Number.isFinite(a) && a >= 0 && a <= 100) accVals.push(a);
              attemptList.push({
                id: `sess_${d.id}`,
                title: s.mode || 'Practice Session',
                type: 'Practice',
                wpm: w,
                accuracy: Number.isFinite(a) ? Number(a.toFixed(1)) : null,
                rank: null,
                date: s.completedAt || s.loginAt || s.createdAt || null,
              });
            }
          });
        }

        // Latest live playground snapshot
        if (pgSnap.status === 'fulfilled' && pgSnap.value?.exists?.()) {
          const pg = pgSnap.value.data();
          const w = Number(pg.wpm) || 0;
          const a = Number(pg.accuracy);
          if (w > 0) {
            wpmVals.push(w);
            if (Number.isFinite(a) && a >= 0 && a <= 100) accVals.push(a);
            attemptList.push({
              id: `pg_${sKey}`,
              title: 'Latest Playground Round',
              type: 'Playground',
              wpm: w,
              accuracy: Number.isFinite(a) ? Number(a.toFixed(1)) : null,
              rank: pg.rank || null,
              date: pg.updatedAt?.toDate ? pg.updatedAt.toDate().toISOString() : (pg.completedAt || null),
            });
          }
        }

        // Fallback to student doc stats if present
        const docWpm = Number(student.bestWPM || student.wpm || 0);
        const docAcc = Number(student.accuracy);
        if (docWpm > 0 && wpmVals.length === 0) wpmVals.push(docWpm);
        if (Number.isFinite(docAcc) && docAcc > 0 && accVals.length === 0) accVals.push(docAcc);

        attemptList.sort((a, b) => (new Date(b.date || 0).getTime()) - (new Date(a.date || 0).getTime()));

        const avg = (arr) => (arr.length > 0 ? Number((arr.reduce((s, v) => s + v, 0) / arr.length).toFixed(1)) : null);
        setStats({
          bestWpm: wpmVals.length > 0 ? Math.max(...wpmVals, docWpm) : docWpm,
          avgWpm: avg(wpmVals),
          avgAccuracy: avg(accVals),
          matchesPlayed: attemptList.filter(r => r.type === 'Match').length,
          sessionsCount,
        });
        setRecords(attemptList.slice(0, 6));
      } catch {
        // Keep student basic details visible even if history read fails
      } finally {
        if (active) setLoading(false);
      }
    }

    loadStudentHistory();
    return () => { active = false; };
  }, [student, instituteId]);

  if (!student) return null;

  const statusText = student.status || 'Active';
  const isActive = statusText.toLowerCase() === 'active';
  const initial = (student.name || student.studentId || 'S')[0].toUpperCase();

  const handleShowMore = () => {
    onClose();
    navigate(`/admin/students?view=${encodeURIComponent(student.id)}`);
  };

  return createPortal(
    <div
      className="adm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Student details for ${student.name || student.studentId}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="adm-modal" style={{ maxWidth: 520 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {initial}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--adm-text)' }}>
                  {student.name || 'Unnamed Student'}
                </h3>
                <span className={`adm-delta ${isActive ? 'up' : 'flat'}`}>{statusText}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--adm-text-secondary)', fontFamily: 'var(--font-mono)', marginTop: 2 }}>
                ID: {student.studentId || student.id}
              </div>
            </div>
          </div>

          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close student popup">
            <FiX size={16} />
          </button>
        </div>

        {/* Basic Details Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 8,
            padding: 12,
            borderRadius: 10,
            background: 'var(--adm-surface-alt)',
            border: '1px solid var(--adm-border)',
            marginBottom: 14,
            fontSize: 12.2,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <FiLayers size={13} style={{ color: 'var(--adm-primary)', flexShrink: 0 }} />
            <span style={{ color: 'var(--adm-text-secondary)' }}>Batch:</span>
            <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {student.batch || 'Unassigned'}
            </strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <FiCalendar size={13} style={{ color: 'var(--adm-primary)', flexShrink: 0 }} />
            <span style={{ color: 'var(--adm-text-secondary)' }}>Joined:</span>
            <strong>{formatDate(student.createdAt)}</strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <FiMail size={13} style={{ color: 'var(--adm-primary)', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {student.email || 'No email'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <FiPhone size={13} style={{ color: 'var(--adm-primary)', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {student.phone || 'No phone'}
            </span>
          </div>
        </div>

        {/* Typing Stats Summary */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
            {[1, 2, 3, 4].map(i => <DashboardSkeleton key={i} height={60} />)}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, marginBottom: 14 }}>
            {[
              { icon: FiTrendingUp, label: 'Best WPM', val: stats.bestWpm > 0 ? stats.bestWpm : '—', color: '#2563eb' },
              { icon: FiAward, label: 'Avg WPM', val: stats.avgWpm !== null ? stats.avgWpm : '—', color: '#7c3aed' },
              { icon: FiTarget, label: 'Accuracy', val: stats.avgAccuracy !== null ? `${stats.avgAccuracy}%` : '—', color: '#16a34a' },
              { icon: FiClock, label: 'Sessions', val: stats.matchesPlayed + stats.sessionsCount, color: '#d97706' },
            ].map(item => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 10,
                    background: 'var(--adm-surface-alt)',
                    border: '1px solid var(--adm-border)',
                    textAlign: 'center',
                  }}
                >
                  <Icon size={14} style={{ color: item.color, marginBottom: 3 }} />
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--adm-text)' }}>
                    {item.val}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--adm-text-secondary)' }}>{item.label}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recent Typing Records */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--adm-text)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <FiUser size={13} style={{ color: 'var(--adm-primary)' }} /> Recent Typing Records
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[1, 2, 3].map(i => <DashboardSkeleton key={i} height={38} />)}
            </div>
          ) : records.length === 0 ? (
            <div
              style={{
                padding: '14px 12px',
                borderRadius: 9,
                border: '1px dashed var(--adm-border)',
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--adm-text-secondary)',
              }}
            >
              No typing match or practice records found for this student yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 190, overflowY: 'auto' }}>
              {records.map(r => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 9,
                    background: 'var(--adm-surface-alt)',
                    border: '1px solid var(--adm-border)',
                    fontSize: 12,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.title}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--adm-text-secondary)' }}>
                      {r.type} &middot; {formatDate(r.date)}
                      {r.rank ? ` · Rank #${r.rank}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
                    <strong style={{ color: 'var(--adm-primary)' }}>{r.wpm} WPM</strong>
                    {r.accuracy !== null && (
                      <span style={{ color: 'var(--adm-success)' }}>{r.accuracy}%</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={handleShowMore}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            Show More <FiArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
