import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  FiUsers, FiZap, FiTarget, FiX, FiClock, FiAward,
  FiActivity, FiShare2, FiMaximize, FiMinimize, FiCopy,
  FiCheck, FiBarChart2, FiMessageCircle, FiPlay, FiType,
  FiCalendar, FiGlobe, FiRadio, FiInfo, FiTrendingUp, FiEye, FiPauseCircle
} from 'react-icons/fi';
import { useCompetitionClock } from '../hooks/useCompetitionClock';
import { isParticipantStale, calculateDeadlineTimer, classifyParticipantPresence, CONNECTION_STALE_MS } from '../lib/serverTimer';
import { compareParticipantsOverall } from '../lib/ranking';
import Seo from '../components/Seo';
import Avatar from '../components/Avatar';

export default function LiveViewer() {
  const { compId } = useParams();
  const [settings, setSettings] = useState(null);
  const [liveParticipants, setLiveParticipants] = useState([]);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState('—');
  const [connectionStatus, setConnectionStatus] = useState('connected');
  const [showContentModal, setShowContentModal] = useState(false);
  const [contentStudentId, setContentStudentId] = useState(null);
  const resultsRef = useRef(null);
  const hasAutoScrolledRef = useRef(false);

  // Ranking controls matching screenshot
  const [rankTab, setRankTab] = useState('overall'); // 'overall' | 'speed' | 'accuracy' | 'typed'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'completed' | 'offline'

  const { now: serverNow, ready: clockReady } = useCompetitionClock(compId || 'playground', settings?.status);
  const [presenceTime, setPresenceTime] = useState(null);

  useEffect(() => {
    const ref = compId ? doc(db, 'competitions', compId) : doc(db, 'settings', 'playground');
    const unsub = onSnapshot(ref, (snap) => {
      const data = snap.data();
      setSettings(data && compId ? {
        ...data,
        startedAt: data.startTime,
        status: data.status === 'completed' ? 'ended' : data.status,
      } : data || null);
      setLoading(false);
    }, (err) => {
      console.error('Settings listener err:', err);
      setConnectionStatus('disconnected');
      setLoading(false);
    });
    return () => unsub();
  }, [compId]);

  useEffect(() => {
    const ref = compId ? collection(db, 'competitions', compId, 'participants') : collection(db, 'playground_participants');
    const unsub = onSnapshot(ref, (snap) => {
      const docs = snap.docs.map(d => {
        const data = d.data();
        return { ...data, id: d.id, updatedAt: data.updatedAt || data.lastUpdate || data.completedAt };
      });
      setLiveParticipants(docs);
      setLastSyncTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setConnectionStatus('connected');
    }, (err) => {
      console.error('Participants listener error:', err);
      setConnectionStatus('disconnected');
    });
    return () => unsub();
  }, [compId]);

  useEffect(() => {
    const updateTimer = () => {
      if (!clockReady) return;
      const timestamp = serverNow();
      setPresenceTime(timestamp);
      if (settings?.startedAt && settings?.duration && settings?.status === 'active') {
        const timerResult = calculateDeadlineTimer(settings.startedAt, settings.duration, settings.endsAt, timestamp);
        setTimeRemaining(timerResult.timeLeft);
      } else if (settings?.status === 'ended') {
        setTimeRemaining(0);
      } else {
        setTimeRemaining(Number(settings?.duration) || 0);
      }
    };
    updateTimer();
    const timer = setInterval(updateTimer, 250);
    return () => clearInterval(timer);
  }, [settings?.startedAt, settings?.duration, settings?.status, settings?.endsAt, clockReady, serverNow]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  const totalChars = settings?.paragraph ? settings.paragraph.length : 0;
  const totalWords = settings?.paragraph ? settings.paragraph.trim().split(/\s+/).filter(Boolean).length : 0;

  const roundStartedAt = settings?.roundStartedAt;
  const rankedParticipants = useMemo(() => {
    const source = liveParticipants.filter(participant =>
      !roundStartedAt || participant.roundStartedAt === roundStartedAt
    );
    return [...source]
      .sort((a, b) => {
        if (rankTab === 'speed') {
          const d = (Number(b.wpm) || 0) - (Number(a.wpm) || 0);
          if (d !== 0) return d;
        } else if (rankTab === 'accuracy') {
          const d = (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0);
          if (d !== 0) return d;
        } else if (rankTab === 'typed') {
          const d = (Number(b.totalTyped) || Number(b.correctChars) || 0) - (Number(a.totalTyped) || Number(a.correctChars) || 0);
          if (d !== 0) return d;
        }
        // Overall / tiebreaker: unified ranking engine
        return compareParticipantsOverall(a, b);
      })
      .map((p, idx) => ({ ...p, authoritativeRank: idx + 1 }));
  }, [liveParticipants, rankTab, roundStartedAt]);

  const displayTable = useMemo(() => {
    return rankedParticipants.filter(p => {
      if (statusFilter === 'all') return true;
      const stale = isParticipantStale(p.updatedAt, CONNECTION_STALE_MS, presenceTime ?? 0);
      if (statusFilter === 'active') return !p.finished && !stale;
      if (statusFilter === 'completed') return !!p.finished;
      if (statusFilter === 'offline') return !p.finished && stale;
      return true;
    });
  }, [rankedParticipants, statusFilter, presenceTime]);

  const totalJoined = rankedParticipants.length;
  const activeOnlineCount = rankedParticipants.filter(p => !p.finished && !isParticipantStale(p.updatedAt, CONNECTION_STALE_MS, presenceTime ?? 0)).length;
  const topSpeed = totalJoined > 0 ? Math.max(...rankedParticipants.map(p => Number(p.wpm) || 0)) : 0;
  const bestAccuracy = totalJoined > 0 ? Math.max(...rankedParticipants.map(p => Number(p.accuracy) || 0)) : 0;
  const avgTyped = totalJoined > 0
    ? Math.round(rankedParticipants.reduce((sum, p) => sum + (Number(p.totalTyped) || Number(p.correctChars) || 0), 0) / totalJoined)
    : 0;

  const isLive = settings?.status === 'active';
  const isWaiting = settings?.status === 'waiting' || settings?.status === 'countdown';
  const isEnded = settings?.status === 'ended';
  const isTimeUp = isEnded || (isLive && clockReady && Number.isFinite(presenceTime) && timeRemaining <= 0);

  // Auto-scroll smoothly to Results when live timer hits 0 / competition ends
  useEffect(() => {
    if (isTimeUp && !hasAutoScrolledRef.current) {
      hasAutoScrolledRef.current = true;
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    } else if (!isTimeUp) {
      hasAutoScrolledRef.current = false;
    }
  }, [isTimeUp]);

  const contentStudent = useMemo(() => {
    if (!contentStudentId) return null;
    return rankedParticipants.find(p => p.id === contentStudentId || p.studentId === contentStudentId) || null;
  }, [rankedParticipants, contentStudentId]);

  const formatSeconds = (sec) => {
    const safe = Math.max(0, Math.floor(Number(sec) || 0));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
  };

  const getParticipantTimeLeft = (p) => {
    if (p.finished || isTimeUp) return 0;
    if (clockReady && Number.isFinite(presenceTime)) {
      if (p.endsAt) {
        return calculateDeadlineTimer(settings?.startedAt, settings?.duration, p.endsAt, presenceTime).timeLeft;
      }
      if (isLive) return timeRemaining;
    }
    if (Number.isFinite(Number(p.timeLeft))) return Math.max(0, Math.floor(Number(p.timeLeft)));
    return isLive ? timeRemaining : null;
  };

  const durationSec = Number(settings?.duration) || 600;
  const timeProgress = durationSec > 0 ? Math.min(100, Math.round(((durationSec - timeRemaining) / durationSec) * 100)) : 0;
  const mins = String(Math.floor(timeRemaining / 60)).padStart(2, '0');
  const secs = String(timeRemaining % 60).padStart(2, '0');

  const top3 = rankedParticipants.slice(0, 3);

  // Real-time activity list derived from actual participant metrics
  const activityFeed = useMemo(() => {
    const items = [];
    if (rankedParticipants[0]) {
      const p = rankedParticipants[0];
      items.push({ icon: <FiTrendingUp size={13} />, color: 'var(--accent-success)', text: `${p.name} leads at ${p.wpm || 0} WPM`, meta: `Rank #1` });
    }
    const accLeader = [...rankedParticipants].sort((a, b) => (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0))[0];
    if (accLeader) {
      items.push({ icon: <FiTarget size={13} />, color: 'var(--accent-primary)', text: `${accLeader.name} hit ${accLeader.accuracy || 0}% accuracy`, meta: 'Precision' });
    }
    const finishedCount = rankedParticipants.filter(p => p.finished).length;
    if (finishedCount > 0) {
      items.push({ icon: <FiCheck size={13} />, color: 'var(--accent-success)', text: `${finishedCount} student(s) completed`, meta: 'Finished' });
    }
    if (totalJoined > 0) {
      items.push({ icon: <FiUsers size={13} />, color: 'var(--text-secondary)', text: `${totalJoined} participant(s) joined`, meta: lastSyncTime });
    }
    return items;
  }, [rankedParticipants, totalJoined, lastSyncTime]);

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

  const tabBtnStyle = (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    height: '34px',
    padding: '0 13px',
    borderRadius: '8px',
    border: active ? 'none' : '1px solid var(--bg-glass-border)',
    background: active ? 'var(--accent-primary)' : 'var(--bg-input)',
    color: active ? '#ffffff' : 'var(--text-secondary)',
    fontSize: '12.5px',
    fontWeight: 500,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  });

  const progressColor = (rank) => {
    if (rank === 1) return '#059669';
    if (rank === 2) return '#2563eb';
    if (rank === 3) return '#d97706';
    return 'var(--accent-primary)';
  };

  return (
    <div className="page-container fade-in" style={{ maxWidth: '1280px', padding: '24px 20px 60px' }}>
      <Seo
        title="Live Arena | Z Typers"
        description="Real-time typing competition arena, podium rankings, and live telemetry."
      />

      {/* ── 1. HEADER ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '14px', marginBottom: '18px',
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(24px, 3.2vw, 28px)', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              Live Arena
            </h1>
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 600, letterSpacing: '0.04em',
              background: isLive ? '#dc2626' : 'var(--bg-input)',
              color: isLive ? '#ffffff' : 'var(--text-secondary)',
              border: isLive ? 'none' : '1px solid var(--bg-glass-border)',
            }}>
              <span className={isLive ? 'live-pulse' : ''} style={{ width: '6px', height: '6px', borderRadius: '50%', background: isLive ? '#fff' : 'var(--text-muted)' }} />
              {isLive ? 'LIVE' : isWaiting ? 'WAITING' : isEnded ? 'ENDED' : 'STANDBY'}
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '3px 0 0' }}>
            {settings?.competitionTitle || 'Live Typing Championship'} · Real-time leaderboard
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/playground" className="btn btn-primary btn-sm" style={{ height: '38px', padding: '0 16px' }}>
            <FiPlay size={13} /> Join Match
          </Link>
          <Link to="/compare" className="btn btn-secondary btn-sm" style={{ height: '38px', padding: '0 14px' }}>
            <FiBarChart2 size={14} /> Compare
          </Link>
          <button type="button" onClick={() => setShowShareModal(true)} className="btn btn-secondary btn-sm" style={{ height: '38px', padding: '0 14px' }}>
            <FiShare2 size={14} /> Share
          </button>
          <button type="button" onClick={toggleFullscreen} className="btn btn-secondary btn-sm" style={{ height: '38px', padding: '0 11px' }} aria-label="Toggle fullscreen">
            {isFullscreen ? <FiMinimize size={14} /> : <FiMaximize size={14} />}
          </button>
        </div>
      </div>

      {/* ── 2. EVENT BANNER WITH TIME LEFT BAR ── */}
      <div style={{
        ...cardStyle,
        padding: '18px 22px',
        marginBottom: '18px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '18px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', minWidth: 0, flex: '1 1 320px' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '12px', flexShrink: 0,
            background: 'var(--accent-primary)', color: '#ffffff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <FiAward size={26} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', fontWeight: 500, color: isLive ? 'var(--accent-success)' : 'var(--text-muted)' }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: connectionStatus === 'connected' ? 'var(--accent-success)' : 'var(--accent-danger)' }} />
              {isLive ? 'Live Now' : isWaiting ? 'Ready to start' : isEnded ? 'Match ended' : 'Standby'} · Synced {lastSyncTime}
            </div>
            <div style={{ fontSize: '19px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', marginTop: '2px' }}>
              {settings?.competitionTitle || 'Live Typing Competition'}
            </div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <FiCalendar size={12} /> {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <FiClock size={12} /> Duration: {Math.round(durationSec / 60)} min
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <FiActivity size={12} /> Difficulty: {settings?.difficulty ? String(settings.difficulty).toUpperCase() : 'MEDIUM'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <FiUsers size={12} /> {totalJoined} Participants
              </span>
            </div>
          </div>
        </div>

        <div style={{
          paddingLeft: '20px',
          borderLeft: '1px solid var(--bg-glass-border)',
          minWidth: '170px',
          textAlign: 'center',
        }} className="live-timer-box">
          <div style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--text-muted)', marginBottom: '2px' }}>
            {isEnded ? 'Match Ended' : 'Time Left'}
          </div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '7px',
            fontFamily: 'var(--font-mono)', fontSize: '26px', fontWeight: 600,
            color: isLive && timeRemaining <= 15 ? 'var(--accent-danger)' : 'var(--accent-primary)',
            lineHeight: 1.15,
          }}>
            <FiClock size={18} /> {mins}:{secs}
          </div>
          <div style={{ height: '5px', background: 'var(--bg-input)', borderRadius: '999px', overflow: 'hidden', marginTop: '8px' }}>
            <div style={{ width: `${isLive ? timeProgress : 0}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.5s linear' }} />
          </div>
        </div>
      </div>

      {/* ── 3. 4 KPI CARDS ── */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '14px', marginBottom: '18px',
      }}>
        {[
          { icon: <FiUsers size={18} />, value: `${activeOnlineCount} / ${totalJoined}`, label: 'Participants (Live)', color: 'var(--accent-primary)', pill: activeOnlineCount > 0 ? 'Active' : null },
          { icon: <FiZap size={18} />, value: `${topSpeed} WPM`, label: 'Top Speed (Live)', color: 'var(--accent-success)' },
          { icon: <FiTarget size={18} />, value: `${bestAccuracy}%`, label: 'Best Accuracy', color: 'var(--accent-primary)' },
          { icon: <FiType size={18} />, value: totalChars > 0 ? `${avgTyped} / ${totalChars}` : `${avgTyped}`, label: 'Avg. Typed (Chars)', color: 'var(--rank-gold)' },
        ].map((k, i) => (
          <div key={i} style={{ ...cardStyle, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '42px', height: '42px', borderRadius: '10px', flexShrink: 0,
              background: 'var(--bg-input)', color: k.color,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {k.icon}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {k.value}
                </div>
                {k.pill && (
                  <span style={{
                    fontSize: '10.5px', fontWeight: 500, padding: '2px 7px', borderRadius: '999px',
                    background: 'rgba(5,150,105,0.12)', color: 'var(--accent-success)',
                  }}>
                    {k.pill}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{k.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── TIME UP BANNER ── */}
      {isTimeUp && (
        <div style={{
          ...cardStyle,
          padding: '14px 18px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          background: 'rgba(220,38,38,0.08)',
          border: '1px solid rgba(220,38,38,0.28)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-danger)', fontWeight: 600, fontSize: '14px' }}>
            <FiPauseCircle size={18} />
            <span>Time Up! Typing has been paused for all participants — showing final results.</span>
          </div>
          <button
            type="button"
            onClick={() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="btn btn-secondary btn-sm"
          >
            Jump to Results
          </button>
        </div>
      )}

      {/* ── 4. MAIN 2-COLUMN GRID ── */}
      <div ref={resultsRef} id="live-results" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 310px', gap: '18px', alignItems: 'start', scrollMarginTop: '80px' }} className="live-arena-grid">
        {/* LEFT: Live Rankings Card */}
        <div style={{ ...cardStyle, overflow: 'hidden' }}>
          {/* Rankings Toolbar */}
          <div style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--bg-glass-border)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            flexWrap: 'wrap', gap: '12px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
              <FiAward size={17} style={{ color: 'var(--accent-primary)' }} /> Live Rankings
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button type="button" onClick={() => setRankTab('overall')} style={tabBtnStyle(rankTab === 'overall')}>
                <FiAward size={12} /> Overall
              </button>
              <button type="button" onClick={() => setRankTab('speed')} style={tabBtnStyle(rankTab === 'speed')}>
                <FiZap size={12} /> Speed
              </button>
              <button type="button" onClick={() => setRankTab('accuracy')} style={tabBtnStyle(rankTab === 'accuracy')}>
                <FiTarget size={12} /> Accuracy
              </button>
              <button type="button" onClick={() => setRankTab('typed')} style={tabBtnStyle(rankTab === 'typed')}>
                <FiType size={12} /> Typed
              </button>
              <button
                type="button"
                onClick={() => { setContentStudentId(rankedParticipants[0]?.id || null); setShowContentModal(true); }}
                style={tabBtnStyle(showContentModal)}
                disabled={!settings?.paragraph}
                title="View live typing content"
              >
                <FiEye size={12} /> Show Content
              </button>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                style={{ height: '34px', fontSize: '12.5px', minWidth: '120px' }}
              >
                <option value="all">All Students</option>
                <option value="active">Typing Now</option>
                <option value="completed">Completed</option>
                <option value="offline">Offline</option>
              </select>
            </div>
          </div>

          {/* Top 3 Podium Showcase */}
          {top3.length > 0 && (
            <div style={{
              padding: '24px 16px 18px',
              borderBottom: '1px solid var(--bg-glass-border)',
              display: 'grid',
              gridTemplateColumns: top3.length === 1 ? '1fr' : 'repeat(3, minmax(0, 1fr))',
              gap: '12px',
              alignItems: 'end',
            }} className="live-podium-grid">
              {(top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3).map((p) => {
                const isFirst = p.authoritativeRank === 1;
                const accent = p.authoritativeRank === 1 ? '#d97706' : p.authoritativeRank === 2 ? '#64748b' : '#b45309';
                const cardBg = p.authoritativeRank === 1 ? 'rgba(217,119,6,0.12)' : 'var(--bg-input)';
                return (
                  <div
                    key={p.id}
                    onClick={() => setSelectedStudent(p)}
                    style={{
                      textAlign: 'center',
                      cursor: 'pointer',
                      padding: isFirst ? '18px 12px 14px' : '14px 10px 12px',
                      borderRadius: '12px',
                      background: cardBg,
                      border: `1px solid ${isFirst ? 'rgba(217,119,6,0.38)' : 'var(--bg-glass-border)'}`,
                    }}
                  >
                    <Avatar
                      name={p.name || 'Student'}
                      seed={p.studentId || p.id || p.name}
                      size={isFirst ? 56 : 46}
                      border={`2.5px solid ${accent}`}
                      style={{ margin: '0 auto 8px', display: 'block' }}
                    />
                    <div style={{
                      display: 'inline-block', padding: '1px 8px', borderRadius: '999px',
                      fontSize: '10.5px', fontWeight: 600, color: accent,
                      background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                      marginBottom: '6px', fontFamily: 'var(--font-mono)',
                    }}>
                      #{p.authoritativeRank}
                    </div>
                    <div style={{ fontSize: isFirst ? '15px' : '13.5px', fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.name || 'Student'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', marginTop: '3px' }}>
                      {p.wpm || 0} WPM | {p.accuracy || 0}%
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Rankings Table */}
          {loading ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading live arena...</div>
          ) : displayTable.length === 0 ? (
            <div style={{ padding: '52px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                No participants yet
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '340px', margin: '0 auto 16px' }}>
                When students join the Playground and start typing, live standings stream here instantly.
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
                    <th style={{ width: '56px' }}>#</th>
                    <th>Student (ID)</th>
                    <th style={{ minWidth: '140px' }}>Progress</th>
                    <th>Typed</th>
                    <th>Speed</th>
                    <th>Accuracy</th>
                    <th>Remaining Time</th>
                    <th>Connection</th>
                    <th>Activity</th>
                    <th style={{ textAlign: 'right' }}>Content</th>
                  </tr>
                </thead>
                <tbody>
                  {displayTable.map(p => {
                    const presence = classifyParticipantPresence(p, presenceTime ?? NaN, isTimeUp);
                    const pct = Math.min(100, Math.round(p.progress || 0));
                    const typed = Number(p.totalTyped) || Number(p.correctChars) || 0;
                    const studentTimeLeft = getParticipantTimeLeft(p);
                    const badge = presence.activity === 'Finished'
                      ? { label: 'Finished', color: 'var(--accent-primary)', bg: 'rgba(37,99,235,0.1)' }
                      : presence.activity === 'Time Up'
                        ? { label: 'Time Up', color: 'var(--accent-danger)', bg: 'rgba(239,68,68,0.12)' }
                        : presence.activity === 'Typing'
                          ? { label: 'Typing', color: 'var(--accent-success)', bg: 'rgba(5,150,105,0.12)' }
                          : presence.activity === 'Disconnected'
                            ? { label: 'Disconnected', color: 'var(--accent-danger)', bg: 'rgba(239,68,68,0.1)' }
                            : { label: presence.activity, color: 'var(--text-muted)', bg: 'var(--bg-input)' };

                    return (
                      <tr key={p.id} onClick={() => setSelectedStudent(p)} style={{ cursor: 'pointer' }}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: p.authoritativeRank <= 3 ? 'var(--rank-gold)' : 'var(--text-secondary)' }}>
                          #{p.authoritativeRank}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                            <Avatar name={p.name || 'Student'} seed={p.studentId || p.id || p.name} size={30} />
                            <div>
                              <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.name || 'Student'}</span>
                              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginLeft: '6px' }}>
                                ({p.studentId || p.id})
                              </span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ flex: 1, height: '7px', borderRadius: '999px', background: 'var(--bg-input)', overflow: 'hidden', minWidth: '72px' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: progressColor(p.authoritativeRank), transition: 'width 0.3s ease' }} />
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', width: '34px' }}>{pct}%</span>
                          </div>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                          {totalChars > 0 ? `${typed} / ${totalChars}` : typed}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-primary)' }}>
                          {p.wpm || 0}
                        </td>
                        <td>
                          <span style={{
                            display: 'inline-block', padding: '2px 8px', borderRadius: '999px',
                            fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 500,
                            background: (p.accuracy || 0) >= 90 ? 'rgba(5,150,105,0.12)' : 'rgba(217,119,6,0.12)',
                            color: (p.accuracy || 0) >= 90 ? 'var(--accent-success)' : 'var(--accent-warning)',
                          }}>
                            {p.accuracy || 0}%
                          </span>
                        </td>
                        <td style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 600,
                          color: (p.finished || isTimeUp || (studentTimeLeft !== null && studentTimeLeft <= 15))
                            ? 'var(--accent-danger)'
                            : 'var(--text-primary)',
                        }}>
                          {studentTimeLeft === null ? '—' : formatSeconds(studentTimeLeft)}
                        </td>
                        <td>
                          <span style={{
                            fontSize: '12px',
                            fontWeight: 500,
                            color: presence.connection === 'Connected' ? 'var(--accent-success)' : presence.connection === 'Offline' ? 'var(--accent-danger)' : 'var(--text-muted)',
                          }}>
                            {clockReady ? presence.connection : 'Syncing...'}
                          </span>
                        </td>
                        <td>
                          <span style={{
                            display: 'inline-flex', alignItems: 'center', gap: '5px',
                            padding: '3px 9px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 500,
                            color: badge.color, background: badge.bg,
                          }}>
                            <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: badge.color }} />
                            {badge.label}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setContentStudentId(p.id);
                              setShowContentModal(true);
                            }}
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '4px 10px', fontSize: '11.5px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                            title={`View what ${p.name || 'student'} is typing live`}
                          >
                            <FiEye size={12} /> Show
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: Live Activity + Competition Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Live Activity */}
          <div style={{ ...cardStyle, padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '14px' }}>
              <FiRadio size={15} style={{ color: 'var(--accent-primary)' }} /> Live Activity
            </div>
            {activityFeed.length === 0 ? (
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Waiting for live updates...</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activityFeed.map((a, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', fontSize: '12.5px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span style={{ color: a.color, display: 'flex', flexShrink: 0 }}>{a.icon}</span>
                      <span style={{ color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.text}</span>
                    </div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', flexShrink: 0 }}>{a.meta}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Competition Info */}
          <div style={{ ...cardStyle, padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '14px' }}>
              <FiInfo size={15} style={{ color: 'var(--accent-primary)' }} /> Competition Info
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', fontSize: '13px' }}>
              {[
                { icon: <FiCalendar size={13} />, label: 'Mode', value: 'Live Competition' },
                { icon: <FiType size={13} />, label: 'Text Length', value: totalWords > 0 ? `${totalWords} Words` : '—' },
                { icon: <FiClock size={13} />, label: 'Duration', value: `${Math.round(durationSec / 60)} Minutes` },
                { icon: <FiActivity size={13} />, label: 'Difficulty', value: settings?.difficulty ? String(settings.difficulty).toUpperCase() : 'MEDIUM' },
                { icon: <FiGlobe size={13} />, label: 'Language', value: 'English Typing' },
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', paddingBottom: '8px', borderBottom: i < 4 ? '1px solid var(--bg-glass-border)' : 'none' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', color: 'var(--text-muted)' }}>
                    {row.icon} {row.label}
                  </span>
                  <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 980px) {
          .live-arena-grid { grid-template-columns: 1fr !important; }
          .live-timer-box { border-left: none !important; padding-left: 0 !important; width: 100%; border-top: 1px solid var(--bg-glass-border); padding-top: 14px; }
        }
        @media (max-width: 600px) {
          .live-podium-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* Participant Detail Drawer */}
      {selectedStudent && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,23,42,0.58)', backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'flex-end' }}
          onClick={() => setSelectedStudent(null)}
        >
          <div onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', width: '100%', height: '100%', overflowY: 'auto', background: 'var(--bg-secondary)', borderLeft: '1px solid var(--bg-glass-border)', padding: '26px 22px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{selectedStudent.name}</h2>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', fontFamily: 'var(--font-mono)' }}>
                  Rank #{selectedStudent.authoritativeRank} · ID: {selectedStudent.studentId || selectedStudent.id}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedStudent(null)} className="btn btn-secondary btn-sm" style={{ padding: '6px' }}>
                <FiX size={16} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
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
            <button
              type="button"
              onClick={() => { setContentStudentId(selectedStudent.id); setShowContentModal(true); }}
              className="btn btn-secondary"
              style={{ justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <FiEye size={14} /> Show Live Content
            </button>
            <button type="button" onClick={() => setSelectedStudent(null)} className="btn btn-primary" style={{ marginTop: 'auto', justifyContent: 'center' }}>
              Close
            </button>
          </div>
        </div>
      )}

      {/* Live Content Viewer Modal */}
      {showContentModal && (
        <div
          className="modal-overlay"
          style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(15,23,42,0.65)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
          onClick={() => setShowContentModal(false)}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              ...cardStyle,
              width: '100%',
              maxWidth: '820px',
              maxHeight: '85vh',
              overflowY: 'auto',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, margin: 0, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FiEye style={{ color: 'var(--accent-primary)' }} />
                  {contentStudent ? `${contentStudent.name}'s Live Content` : 'Live Competition Content'}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px', fontFamily: 'var(--font-mono)' }}>
                  {contentStudent
                    ? `Rank #${contentStudent.authoritativeRank} · ${contentStudent.wpm || 0} WPM · ${contentStudent.accuracy || 0}% Acc · Time Left: ${getParticipantTimeLeft(contentStudent) === null ? '—' : formatSeconds(getParticipantTimeLeft(contentStudent))}`
                    : `${totalWords} Words · ${totalChars} Characters · Time Left: ${mins}:${secs}`}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {rankedParticipants.length > 0 && (
                  <select
                    value={contentStudentId || ''}
                    onChange={e => setContentStudentId(e.target.value || null)}
                    style={{ height: '34px', fontSize: '12.5px', minWidth: '170px' }}
                  >
                    <option value="">Full Passage</option>
                    {rankedParticipants.map(p => (
                      <option key={p.id} value={p.id}>
                        #{p.authoritativeRank} {p.name || p.id} ({p.progress || 0}%)
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => setShowContentModal(false)}
                  className="btn btn-secondary btn-sm"
                  style={{ padding: '6px' }}
                  aria-label="Close content modal"
                >
                  <FiX size={16} />
                </button>
              </div>
            </div>

            {!settings?.paragraph ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13.5px' }}>
                No active paragraph content available right now.
              </div>
            ) : (() => {
              const passage = settings.paragraph;
              const idx = contentStudent
                ? Math.min(passage.length, Math.max(0, Number(contentStudent.charIndex ?? contentStudent.totalTyped ?? 0)))
                : 0;
              const errSet = new Set(Array.isArray(contentStudent?.errorIndices) ? contentStudent.errorIndices : []);
              const highlightStart = Math.max(0, idx - 120);
              return (
                <>
                  {contentStudent && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ flex: 1, height: '8px', borderRadius: '999px', background: 'var(--bg-input)', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.min(100, Math.round((idx / Math.max(1, passage.length)) * 100))}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.3s ease' }} />
                      </div>
                      <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                        {idx} / {passage.length} chars ({Math.min(100, Math.round((idx / Math.max(1, passage.length)) * 100))}%)
                      </span>
                    </div>
                  )}
                  <div style={{
                    padding: '16px 18px',
                    borderRadius: '12px',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--bg-glass-border)',
                    fontFamily: settings?.typingFont || "'Inter', system-ui, -apple-system, sans-serif",
                    fontSize: `${Math.min(22, Number(settings?.typingFontSize) || 16)}px`,
                    lineHeight: 1.85,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    maxHeight: '55vh',
                    overflowY: 'auto',
                  }}>
                    {contentStudent ? (
                      <>
                        {highlightStart > 0 && (
                          <span style={{ color: 'var(--accent-success)' }}>{passage.slice(0, highlightStart)}</span>
                        )}
                        {passage.slice(highlightStart, idx).split('').map((ch, rel) => {
                          const abs = highlightStart + rel;
                          const isErr = errSet.has(abs);
                          return (
                            <span
                              key={abs}
                              style={{
                                color: isErr ? '#dc2626' : 'var(--accent-success)',
                                background: isErr ? 'rgba(220,38,38,0.14)' : 'transparent',
                                borderRadius: isErr ? '3px' : 0,
                              }}
                            >
                              {ch}
                            </span>
                          );
                        })}
                        {idx < passage.length && (
                          <span style={{
                            background: 'rgba(37,99,235,0.2)',
                            borderBottom: '2px solid var(--accent-primary)',
                            color: 'var(--text-primary)',
                            padding: '0 1px',
                            borderRadius: '2px',
                          }}>
                            {passage[idx]}
                          </span>
                        )}
                        <span style={{ color: 'var(--text-muted)' }}>{passage.slice(idx + 1)}</span>
                      </>
                    ) : (
                      <span style={{ color: 'var(--text-primary)' }}>{passage}</span>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Share Modal */}
      {showShareModal && (
        <div className="modal-overlay" onClick={() => setShowShareModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '420px', padding: '24px' }}>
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
                href={`https://wa.me/?text=${encodeURIComponent(`Watch Z Typers Live Arena: ${window.location.href}`)}`}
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
          padding: '10px 16px', fontSize: '13px', fontWeight: 500, boxShadow: 'var(--shadow-md)',
          display: 'flex', alignItems: 'center', gap: '8px',
        }}>
          <FiCheck style={{ color: 'var(--accent-success)' }} /> Link copied
        </div>
      )}
    </div>
  );
}
