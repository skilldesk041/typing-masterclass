import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  FiAward,
  FiBarChart2,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDollarSign,
  FiExternalLink,
  FiPlay,
  FiPlus,
  FiRadio,
  FiSearch,
  FiSquare,
  FiTrash2,
} from 'react-icons/fi';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { confirmDialog } from '../../components/ConfirmDialog';
import { AUDIT_ACTIONS, AUDIT_CATEGORIES, AUDIT_SEVERITY } from '../../lib/auditLogger';
import { logAdminAction } from '../../lib/logAdminAction';
import { DashboardSkeleton, EmptyState } from '../../components/admin/DashboardStates';
import Seo from '../../components/Seo';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Live Active' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'ended', label: 'Completed' },
];

export default function CompetitionsList() {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const instituteId = userData?.instituteId || '';

  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState('');
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  useEffect(() => {
    if (!instituteId) {
      setLoading(false);
      return undefined;
    }
    const q = query(collection(db, 'competitions'), where('instituteId', '==', instituteId));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setCompetitions(list);
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [instituteId]);

  const counts = useMemo(() => ({
    all: competitions.length,
    active: competitions.filter(c => (c.status || '').toLowerCase() === 'active').length,
    upcoming: competitions.filter(c => (c.status || 'upcoming').toLowerCase() === 'upcoming').length,
    ended: competitions.filter(c => ['ended', 'completed'].includes((c.status || '').toLowerCase())).length,
  }), [competitions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return competitions.filter(c => {
      const st = (c.status || 'upcoming').toLowerCase();
      if (tab === 'active' && st !== 'active') return false;
      if (tab === 'upcoming' && st !== 'upcoming') return false;
      if (tab === 'ended' && !['ended', 'completed'].includes(st)) return false;
      if (q && !(c.title || '').toLowerCase().includes(q) && !(c.difficulty || '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [competitions, tab, search]);

  const handleStatusChange = async (comp, nextStatus) => {
    const label = nextStatus === 'active' ? 'Start' : 'End';
    if (nextStatus === 'ended') {
      const ok = await confirmDialog(`End "${comp.title}"? Participants will no longer be able to submit live typing.`);
      if (!ok) return;
    }
    setBusyId(comp.id);
    try {
      const patch = { status: nextStatus };
      if (nextStatus === 'active') patch.startTime = serverTimestamp();
      if (nextStatus === 'ended') patch.endedAt = new Date().toISOString();
      await updateDoc(doc(db, 'competitions', comp.id), patch);

      await logAdminAction({
        user,
        userData,
        action: nextStatus === 'active' ? AUDIT_ACTIONS.COMPETITION_STARTED : AUDIT_ACTIONS.COMPETITION_ENDED,
        category: AUDIT_CATEGORIES.COMPETITION,
        targetType: 'competition',
        targetId: comp.id,
        severity: AUDIT_SEVERITY.MEDIUM,
        metadata: { title: comp.title || '', status: nextStatus },
      });

      notify(`${label}ed "${comp.title}".`);
    } catch (err) {
      alert(err?.message || `Could not ${label.toLowerCase()} competition.`);
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (comp) => {
    const ok = await confirmDialog(`Delete "${comp.title}" permanently? This cannot be undone.`);
    if (!ok) return;
    setBusyId(comp.id);
    try {
      await deleteDoc(doc(db, 'competitions', comp.id));
      await logAdminAction({
        user,
        userData,
        action: AUDIT_ACTIONS.COMPETITION_CANCELLED,
        category: AUDIT_CATEGORIES.COMPETITION,
        targetType: 'competition',
        targetId: comp.id,
        severity: AUDIT_SEVERITY.HIGH,
        metadata: { title: comp.title || '', deleted: true },
      });
      notify(`Deleted "${comp.title}".`);
    } catch (err) {
      alert(err?.message || 'Delete failed.');
    } finally {
      setBusyId('');
    }
  };

  const statusPill = (statusRaw) => {
    const s = (statusRaw || 'upcoming').toLowerCase();
    if (s === 'active') {
      return <span className="adm-delta up"><FiRadio size={10} /> Live</span>;
    }
    if (s === 'ended' || s === 'completed') {
      return <span className="adm-delta flat">Completed</span>;
    }
    return <span className="adm-delta" style={{ background: 'rgba(37,99,235,0.12)', color: 'var(--adm-primary)' }}>Upcoming</span>;
  };

  return (
    <div className="fade-in">
      <Seo title="Competitions — Z Typers Admin" />

      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 500,
            background: '#0f172a',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
          }}
        >
          <FiCheckCircle size={15} style={{ color: '#22c55e' }} /> {toast}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, margin: 0, color: 'var(--adm-text)' }}>
            Competitions
          </h1>
          <p style={{ fontSize: 13, color: 'var(--adm-text-secondary)', margin: '3px 0 0' }}>
            Manage all typing matches, start or end live rounds, configure prizes, and view reports.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link to="/admin/winners" className="btn btn-sm btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FiAward size={14} /> Winners
          </Link>
          <Link to="/admin/prize-calculator" className="btn btn-sm btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FiDollarSign size={14} /> Prize Calculator
          </Link>
          <Link to="/admin/create" className="btn btn-sm btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FiPlus size={14} /> Host New Match
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="adm-kpi-grid">
        {[
          { label: 'Total Competitions', val: counts.all, icon: FiAward, bg: 'rgba(37,99,235,0.12)', color: '#2563eb' },
          { label: 'Live Active', val: counts.active, icon: FiRadio, bg: 'rgba(22,163,74,0.12)', color: '#16a34a' },
          { label: 'Upcoming', val: counts.upcoming, icon: FiClock, bg: 'rgba(124,58,237,0.12)', color: '#7c3aed' },
          { label: 'Completed', val: counts.ended, icon: FiCheckCircle, bg: 'rgba(100,116,139,0.12)', color: '#475569' },
        ].map(k => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="adm-kpi-card" style={{ cursor: 'default' }}>
              <div className="adm-kpi-icon" style={{ background: k.bg, color: k.color }}>
                <Icon size={20} />
              </div>
              <div className="adm-kpi-body">
                {loading ? (
                  <DashboardSkeleton height={24} width={48} />
                ) : (
                  <div className="adm-kpi-value">{k.val}</div>
                )}
                <div className="adm-kpi-label">{k.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter & Search Bar */}
      <div className="adm-card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STATUS_TABS.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`btn btn-sm ${tab === t.id ? 'btn-primary' : 'btn-secondary'}`}
                style={{ borderRadius: 999, padding: '6px 14px', fontSize: 12 }}
              >
                {t.label} ({counts[t.id]})
              </button>
            ))}
          </div>

          <div className="adm-search-box" style={{ width: 240 }}>
            <FiSearch size={14} style={{ color: 'var(--adm-text-secondary)' }} />
            <input
              type="search"
              className="adm-search-input"
              placeholder="Search competition title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[1, 2, 3].map(i => <DashboardSkeleton key={i} height={54} />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FiAward size={20} />}
            title={competitions.length === 0 ? 'No competitions yet' : 'No matching competitions'}
            message={
              competitions.length === 0
                ? 'Host your first typing match to start managing live rounds, prizes, and winners.'
                : 'Try changing the status filter or search query.'
            }
          />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table" style={{ width: '100%', minWidth: 720 }}>
              <thead>
                <tr>
                  <th>Competition</th>
                  <th>Schedule</th>
                  <th>Settings</th>
                  <th>Prize / Fee</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const st = (c.status || 'upcoming').toLowerCase();
                  const isBusy = busyId === c.id;
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid var(--adm-border)' }}>
                      <td style={{ padding: '12px 10px' }}>
                        <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--adm-text)' }}>
                          {c.title || 'Untitled Competition'}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--adm-text-secondary)', marginTop: 2 }}>
                          Target: {c.targetMode === 'batch' ? `${c.targetBatches?.length || 0} batch(es)` : c.targetMode === 'students' ? `${c.targetStudents?.length || 0} student(s)` : 'All students'}
                        </div>
                      </td>

                      <td style={{ padding: '12px 10px', fontSize: 12.2, color: 'var(--adm-text-secondary)' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <FiCalendar size={12} /> {c.date || (c.createdAt ? c.createdAt.slice(0, 10) : '—')}
                        </span>
                      </td>

                      <td style={{ padding: '12px 10px', fontSize: 12.2 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="ui-badge">{c.duration || 60}s</span>
                          <span className="ui-badge" style={{ textTransform: 'capitalize' }}>{c.difficulty || 'easy'}</span>
                        </div>
                      </td>

                      <td style={{ padding: '12px 10px', fontSize: 12.2 }}>
                        <div style={{ fontWeight: 600, color: 'var(--adm-success)' }}>₹{Number(c.prize || 0).toLocaleString('en-IN')}</div>
                        <div style={{ fontSize: 11, color: 'var(--adm-text-secondary)' }}>
                          Fee: {Number(c.entryFee || 0) > 0 ? `₹${c.entryFee}` : 'Free'}
                        </div>
                      </td>

                      <td style={{ padding: '12px 10px' }}>{statusPill(c.status)}</td>

                      <td style={{ padding: '12px 10px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'nowrap' }}>
                          {st === 'upcoming' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(c, 'active')}
                              className="btn btn-sm btn-success"
                              title="Start Match"
                              style={{ padding: '5px 10px', fontSize: 11.5 }}
                            >
                              <FiPlay size={12} /> Start
                            </button>
                          )}
                          {st === 'active' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(c, 'ended')}
                              className="btn btn-sm btn-danger"
                              title="End Match"
                              style={{ padding: '5px 10px', fontSize: 11.5 }}
                            >
                              <FiSquare size={11} /> End
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/manage/${c.id}`)}
                            className="btn btn-sm btn-secondary"
                            title="Live Control & Rankings"
                            style={{ padding: '5px 10px', fontSize: 11.5 }}
                          >
                            <FiExternalLink size={12} /> Manage
                          </button>
                          <Link
                            to={`/admin/prize-calculator/${c.id}`}
                            className="adm-icon-btn"
                            style={{ width: 30, height: 30 }}
                            title="Prize Setup"
                          >
                            <FiDollarSign size={13} />
                          </Link>
                          <Link
                            to="/admin/competition-reports"
                            className="adm-icon-btn"
                            style={{ width: 30, height: 30 }}
                            title="Reports"
                          >
                            <FiBarChart2 size={13} />
                          </Link>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(c)}
                            className="adm-icon-btn"
                            style={{ width: 30, height: 30, color: 'var(--adm-error)' }}
                            title="Delete Competition"
                          >
                            <FiTrash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
