import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  FiUsers, FiZap, FiTarget, FiX, FiClock,
  FiCheckCircle, FiActivity, FiShare2, FiMaximize, FiMinimize,
  FiFilter, FiCopy, FiCheck, FiBarChart2, FiMessageCircle, FiPlay
} from 'react-icons/fi';
import { isParticipantStale, calculateAuthoritativeTimer } from '../lib/serverTimer';
import Seo from '../components/Seo';

export default function LiveViewer() {
  const [settings, setSettings] = useState(null);
  const [liveParticipants, setLiveParticipants] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showFilterPopover, setShowFilterPopover] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState('—');
  const [connectionStatus, setConnectionStatus] = useState('connected');

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [speedSort, setSpeedSort] = useState('desc');

  const frozenParticipantsRef = useRef([]);

  // 1. Subscribe to live playground match settings
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'playground'), (snap) => {
      if (snap.exists()) {
        setSettings(snap.data());
      } else {
        setSettings(null);
      }
      setLoading(false);
    }, (err) => {
      console.error('Settings listener err:', err);
      setConnectionStatus('disconnected');
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // 2. Subscribe to real Firestore live participants
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'playground_participants'), (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setLiveParticipants(docs);
      setLastSyncTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setConnectionStatus('connected');
      if (docs.length > 0) {
        frozenParticipantsRef.current = docs;
      }
    }, (err) => {
      console.error('Participants listener error:', err);
      setConnectionStatus('disconnected');
    });
    return () => unsub();
  }, []);

  // 3. Authoritative timer countdown
  useEffect(() => {
    const updateTimer = () => {
      if (settings?.startedAt && settings?.duration && settings?.status === 'active') {
        const res = calculateAuthoritativeTimer(settings.startedAt, settings.duration);
        setTimeRemaining(res.timeLeft);
      } else if (settings?.status === 'ended') {
        setTimeRemaining(0);
      } else {
        setTimeRemaining(settings?.duration || 0);
      }
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [settings?.startedAt, settings?.duration, settings?.status]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  const rankedParticipants = useMemo(() => {
    const source = liveParticipants.length > 0 ? liveParticipants : frozenParticipantsRef.current;
    return [...source]
      .sort((a, b) => {
        // Rank #1 strictly by overall performance score, then WPM, accuracy, correctChars
        const scoreDiff = (Number(b.score) || 0) - (Number(a.score) || 0);
        if (scoreDiff !== 0) return scoreDiff;
        const wpmDiff = (Number(b.wpm) || 0) - (Number(a.wpm) || 0);
        if (wpmDiff !== 0) return wpmDiff;
        const accDiff = (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0);
        if (accDiff !== 0) return accDiff;
        return (Number(b.correctChars) || Number(b.totalTyped) || 0) - (Number(a.correctChars) || Number(a.totalTyped) || 0);
      })
      .map((p, idx) => ({ ...p, authoritativeRank: idx + 1 }));
  }, [liveParticipants]);

  const displayTable = useMemo(() => {
    return rankedParticipants
      .filter(p => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (!(p.name || '').toLowerCase().includes(q) && !(p.studentId || p.id || '').toLowerCase().includes(q)) {
            return false;
          }
        }
        if (statusFilter !== 'all') {
          const stale = isParticipantStale(p.updatedAt);
          if (statusFilter === 'active' && (p.finished || stale)) return false;
          if (statusFilter === 'completed' && !p.finished) return false;
          if (statusFilter === 'offline' && !stale) return false;
          if (statusFilter === 'in_progress' && (p.finished || stale || (p.progress || 0) === 0)) return false;
        }
        return true;
      })
      .sort((a, b) => speedSort === 'asc' ? (a.wpm || 0) - (b.wpm || 0) : (b.wpm || 0) - (a.wpm || 0));
  }, [rankedParticipants, searchQuery, statusFilter, speedSort]);

  // Real metrics (no hardcoded fake counts)
  const totalJoined = rankedParticipants.length;
  const activeOnlineCount = rankedParticipants.filter(p => !p.finished && !isParticipantStale(p.updatedAt)).length;
  const testsCompletedCount = rankedParticipants.filter(p => p.finished).length;
  const topPerformer = rankedParticipants[0] || null;
  const overallAvgAccuracy = totalJoined > 0
    ? Math.round(rankedParticipants.reduce((sum, p) => sum + (p.accuracy || 0), 0) / totalJoined)
    : 0;
  const overallAvgSpeed = totalJoined > 0
    ? Math.round(rankedParticipants.reduce((sum, p) => sum + (p.wpm || 0), 0) / totalJoined)
    : 0;

  const isLive = settings?.status === 'active';
  const isWaiting = settings?.status === 'waiting' || settings?.status === 'countdown';
  const isEnded = settings?.status === 'ended';

  const mins = String(Math.floor(timeRemaining / 60)).padStart(2, '0');
  const secs = String(timeRemaining % 60).padStart(2, '0');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
  };

  const cardStyle = {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--bg-glass-border)',
    borderRadius: '14px',
    boxShadow: 'var(--shadow-sm)',
  };

  const statusPill = isLive
    ? { text: 'LIVE', color: '#dc2626', bg: 'rgba(220,38,38,0.1)', border: 'rgba(220,38,38,0.3)' }
    : isWaiting
      ? { text: 'WAITING', color: 'var(--accent-warning)', bg: 'rgba(217,119,6,0.1)', border: 'rgba(217,119,6,0.3)' }
      : isEnded
        ? { text: 'ENDED', color: 'var(--text-muted)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' }
        : { text: 'STANDBY', color: 'var(--text-secondary)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' };

  return (
    <div className="page-container fade-in" style={{ maxWidth: '1240px', padding: '28px 20px 64px' }}>
      <Seo
        title="Live Rankings | Z Typers"
        description="Real-time typing competition leaderboard and match statistics."
      />

      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '16px', marginBottom: '22px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 3.5vw, 30px)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
              Live Arena
            </h1>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.05em',
              color: statusPill.color, background: statusPill.bg, border: `1px solid ${statusPill.border}`,
            }}>
              {isLive && <span className="live-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#dc2626' }} />}
              {statusPill.text}
            </span>
          </div>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
            {settings?.competitionTitle || 'Live Typing Session'} • Real-time leaderboard
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <Link to="/playground" className="btn btn-primary btn-sm" style={{ height: '38px', padding: '0 14px' }}>
            <FiPlay size={14} /> Join Match
          </Link>
          <Link to="/compare" className="btn btn-secondary btn-sm" style={{ height: '38px', padding: '0 14px' }}>
            <FiBarChart2 size={14} /> Compare
          </Link>
          <button type="button" onClick={() => setShowShareModal(true)} className="btn btn-secondary btn-sm" style={{ height: '38px', padding: '0 14px' }}>
            <FiShare2 size={14} /> Share
          </button>
          <button type="button" onClick={toggleFullscreen} className="btn btn-secondary btn-sm" style={{ height: '38px', padding: '0 14px' }}>
            {isFullscreen ? <FiMinimize size={14} /> : <FiMaximize size={14} />}
          </button>
        </div>
      </div>

      {/* Match Banner */}
      <div style={{
        ...cardStyle,
        padding: '20px 24px',
        marginBottom: '20px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '18px',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              width: '7px', height: '7px', borderRadius: '50%',
              background: connectionStatus === 'connected' ? 'var(--accent-success)' : 'var(--accent-danger)',
            }} />
            {connectionStatus === 'connected' ? `Connected • Last sync ${lastSyncTime}` : 'Reconnecting...'}
          </div>
          <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            {settings?.competitionTitle || (isLive ? 'Live Competition In Progress' : isWaiting ? 'Match Ready — Waiting for Admin Start' : 'No Active Match Right Now')}
          </div>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <FiClock size={13} /> Duration: {settings?.duration ? `${Math.round(settings.duration / 60)} min` : '—'}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <FiActivity size={13} /> Difficulty: {settings?.difficulty ? String(settings.difficulty).toUpperCase() : '—'}
            </span>
          </div>
        </div>

        <div style={{
          padding: '10px 20px', borderRadius: '12px',
          background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
          textAlign: 'center', minWidth: '132px',
        }}>
          <div style={{ fontSize: '10.5px', fontWeight: 500, letterSpacing: '0.06em', color: 'var(--text-muted)', marginBottom: '2px' }}>
            {isEnded ? 'ENDED' : isLive ? 'TIME LEFT' : 'DURATION'}
          </div>
          <div style={{
            fontFamily: 'var(--font-mono)', fontSize: '28px', fontWeight: 600, lineHeight: 1.1,
            color: isLive && timeRemaining <= 15 ? 'var(--accent-danger)' : 'var(--text-primary)',
          }}>
            {mins}:{secs}
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '14px', marginBottom: '22px',
      }}>
        {[
          { icon: <FiUsers size={18} />, label: 'Participants', value: `${activeOnlineCount} / ${totalJoined}`, sub: 'Active / Total' },
          { icon: <FiZap size={18} />, label: 'Top Speed', value: topPerformer ? `${topPerformer.wpm || 0} WPM` : '—', sub: topPerformer ? topPerformer.name : 'No data yet' },
          { icon: <FiTarget size={18} />, label: 'Avg Accuracy', value: totalJoined > 0 ? `${overallAvgAccuracy}%` : '—', sub: `Avg ${overallAvgSpeed} WPM` },
          { icon: <FiCheckCircle size={18} />, label: 'Completed', value: `${testsCompletedCount}`, sub: totalJoined > 0 ? `of ${totalJoined} joined` : 'Waiting' },
        ].map((item, i) => (
          <div key={i} style={{ ...cardStyle, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
              background: 'var(--bg-input)', color: 'var(--accent-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {item.icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>{item.label}</div>
              <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', lineHeight: 1.2 }}>
                {item.value}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', gap: '20px', alignItems: 'start' }} className="live-grid">
        {/* Rankings Table */}
        <div style={{ ...cardStyle, overflow: 'hidden' }}>
          <div style={{
            padding: '16px 20px', borderBottom: '1px solid var(--bg-glass-border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px',
          }}>
            <h2 style={{ fontSize: '16px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>
              Live Rankings
            </h2>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setShowFilterPopover(v => !v)}
                className="btn btn-secondary btn-sm"
              >
                <FiFilter size={13} /> Filter
              </button>

              {showFilterPopover && (
                <div style={{
                  position: 'absolute', right: 0, top: '42px', zIndex: 50, width: '260px',
                  background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                  borderRadius: '12px', boxShadow: 'var(--shadow-lg)', padding: '16px',
                  display: 'flex', flexDirection: 'column', gap: '12px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>Filter</strong>
                    <button type="button" onClick={() => setShowFilterPopover(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><FiX size={15} /></button>
                  </div>
                  <input
                    type="text"
                    placeholder="Search name or ID..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="input"
                    style={{ height: '36px', fontSize: '13px' }}
                  />
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input" style={{ height: '36px', fontSize: '13px' }}>
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="offline">Offline</option>
                  </select>
                  <select value={speedSort} onChange={e => setSpeedSort(e.target.value)} className="input" style={{ height: '36px', fontSize: '13px' }}>
                    <option value="desc">Speed: High → Low</option>
                    <option value="asc">Speed: Low → High</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setStatusFilter('all'); setSpeedSort('desc'); }}
                    className="btn btn-secondary btn-sm"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>
          </div>

          {loading ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading live data...</div>
          ) : displayTable.length === 0 ? (
            <div style={{ padding: '56px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: '16px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '6px' }}>
                No participants yet
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 auto 18px', maxWidth: '360px', lineHeight: 1.5 }}>
                Once students join the Playground and start typing, live rankings will appear here automatically.
              </p>
              <Link to="/playground" className="btn btn-primary btn-sm">
                <FiPlay size={13} /> Open Playground
              </Link>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th style={{ width: '64px' }}>Rank</th>
                    <th>Participant</th>
                    <th>Status</th>
                    <th>WPM</th>
                    <th>Accuracy</th>
                    <th>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {displayTable.map(p => {
                    const stale = isParticipantStale(p.updatedAt);
                    const rank = p.authoritativeRank;
                    const badge = p.finished
                      ? { label: 'Completed', color: 'var(--accent-primary)', bg: 'rgba(37,99,235,0.1)' }
                      : stale
                        ? { label: 'Offline', color: 'var(--text-muted)', bg: 'var(--bg-input)' }
                        : { label: 'Typing', color: 'var(--accent-success)', bg: 'rgba(5,150,105,0.1)' };

                    return (
                      <tr key={p.id} onClick={() => setSelectedStudent(p)} style={{ cursor: 'pointer' }}>
                        <td style={{ fontWeight: 600, fontFamily: 'var(--font-display)', color: rank <= 3 ? 'var(--rank-gold)' : 'var(--text-secondary)' }}>
                          #{rank}
                        </td>
                        <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.name || 'Student'}</td>
                        <td>
                          <span style={{ fontSize: '11.5px', fontWeight: 500, padding: '3px 8px', borderRadius: '6px', color: badge.color, background: badge.bg }}>
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 500, color: 'var(--accent-primary)' }}>{p.wpm || 0}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: (p.accuracy || 0) >= 90 ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                          {p.accuracy || 0}%
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '72px', height: '6px', borderRadius: '999px', background: 'var(--bg-input)', overflow: 'hidden' }}>
                              <div style={{ width: `${Math.min(100, p.progress || 0)}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.3s ease' }} />
                            </div>
                            <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{p.progress || 0}%</span>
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

        {/* Right Sidebar: Top 3 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ ...cardStyle, padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, margin: '0 0 14px', color: 'var(--text-primary)' }}>
              Top Performers
            </h3>
            {rankedParticipants.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Waiting for live scores...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {rankedParticipants.slice(0, 3).map((p, idx) => (
                  <div
                    key={p.id || idx}
                    onClick={() => setSelectedStudent(p)}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px',
                      padding: '10px 12px', borderRadius: '10px', cursor: 'pointer',
                      background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <span style={{
                        width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0,
                        background: idx === 0 ? 'rgba(217,119,6,0.18)' : 'var(--bg-secondary)',
                        color: idx === 0 ? 'var(--rank-gold)' : 'var(--text-secondary)',
                        fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {idx + 1}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: 500, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                          {p.wpm || 0} WPM • {p.accuracy || 0}%
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ ...cardStyle, padding: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 600, margin: '0 0 12px', color: 'var(--text-primary)' }}>
              Quick Links
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Link to="/events" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>Upcoming Events</Link>
              <Link to="/practice" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>Practice Typing</Link>
              <Link to="/winners" className="btn btn-secondary btn-sm" style={{ justifyContent: 'center' }}>Hall of Winners</Link>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive single-column rule */}
      <style>{`
        @media (max-width: 900px) {
          .live-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Participant Detail Drawer */}
      {selectedStudent && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
            display: 'flex', justifyContent: 'flex-end',
          }}
          onClick={() => setSelectedStudent(null)}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '420px', width: '100%', height: '100%', overflowY: 'auto',
              background: 'var(--bg-secondary)', borderLeft: '1px solid var(--bg-glass-border)',
              padding: '28px 24px', display: 'flex', flexDirection: 'column', gap: '20px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{selectedStudent.name}</h2>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Rank #{selectedStudent.authoritativeRank} • ID: {selectedStudent.studentId || selectedStudent.id}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedStudent(null)} className="btn btn-secondary btn-sm" style={{ padding: '6px' }}>
                <FiX size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {[
                { label: 'WPM', value: selectedStudent.wpm || 0 },
                { label: 'Accuracy', value: `${selectedStudent.accuracy || 0}%` },
                { label: 'Score', value: selectedStudent.score || 0 },
                { label: 'Mistakes', value: selectedStudent.mistakes || 0 },
                { label: 'Correct Chars', value: selectedStudent.correctChars || 0 },
                { label: 'Total Typed', value: selectedStudent.totalTyped || 0 },
              ].map((s, i) => (
                <div key={i} style={{ padding: '14px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)' }}>
                  <div style={{ fontSize: '11px', fontWeight: 500, color: 'var(--text-muted)' }}>{s.label}</div>
                  <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>{s.value}</div>
                </div>
              ))}
            </div>

            <button type="button" onClick={() => setSelectedStudent(null)} className="btn btn-primary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px',
          }}
          onClick={() => setShowShareModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '420px', width: '100%', padding: '24px',
              background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
              borderRadius: '16px', boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 600, margin: 0, color: 'var(--text-primary)' }}>Share Live Rankings</h3>
              <button type="button" onClick={() => setShowShareModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><FiX size={18} /></button>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Share this live leaderboard link with participants or spectators.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button type="button" onClick={handleCopyLink} className="btn btn-secondary" style={{ justifyContent: 'space-between' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}><FiCopy size={14} /> Copy Link</span>
                {copiedToast && <span style={{ color: 'var(--accent-success)', fontSize: '12px' }}>Copied</span>}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Watch Z Typers Live Rankings: ${window.location.href}`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary"
                style={{ justifyContent: 'center', background: '#16a34a', borderColor: '#16a34a' }}
              >
                <FiMessageCircle size={15} /> Share on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {copiedToast && (
        <div style={{
          position: 'fixed', bottom: '20px', right: '20px', zIndex: 10000,
          background: 'var(--bg-secondary)', color: 'var(--text-primary)',
          border: '1px solid var(--bg-glass-border)', borderRadius: '10px',
          padding: '10px 16px', fontSize: '13px', fontWeight: 600, boxShadow: 'var(--shadow-md)',
          display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          <FiCheck style={{ color: 'var(--accent-success)' }} /> Link copied
        </div>
      )}
    </div>
  );
}
