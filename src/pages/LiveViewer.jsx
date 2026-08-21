import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { collection, onSnapshot, doc, setDoc, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
    FiRadio, FiUsers, FiZap, FiTarget, FiAward, FiX, FiHash, FiClock,
    FiCalendar, FiDollarSign, FiArrowRight, FiPlay, FiCheckCircle, FiShield,
    FiList, FiEye, FiAlertCircle
} from 'react-icons/fi';
import { isParticipantStale, calculateAuthoritativeTimer } from '../lib/serverTimer';
import { formatINR, paiseToRupees } from '../lib/prizeEngine';
import Seo from '../components/Seo';

export default function LiveViewer() {
    const { compId: routeCompId } = useParams();
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState('live'); // 'live' | 'history'
    const [participants, setParticipants] = useState([]);
    const [settings, setSettings] = useState(null);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [nextEvent, setNextEvent] = useState(null);
    const [eventCountdown, setEventCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 });
    const [completedPrizeComps, setCompletedPrizeComps] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [viewingCompResults, setViewingCompResults] = useState(null);
    const [compResultParticipants, setCompResultParticipants] = useState([]);
    const [now, setNow] = useState(Date.now());

    // Second-by-second ticker for real-time match expiry
    useEffect(() => {
        const interval = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(interval);
    }, []);

    // 1. Listen to Real-time Match Settings (authoritative live status)
    useEffect(() => {
        const unsub = onSnapshot(doc(db, 'settings', 'playground'), (snap) => {
            if (snap.exists()) {
                setSettings(snap.data());
            } else {
                setSettings(null);
            }
        });
        return () => unsub();
    }, []);

    // Authoritative Live status
    const isLive = settings?.status === 'active';
    const isCountdown = settings?.status === 'countdown';
    const isMatchRunning = isLive || isCountdown;

    // 2. Real-time Live Participants (STRICT: ONLY subscribed when match is actively running)
    useEffect(() => {
        if (!isMatchRunning) {
            setParticipants([]);
            setSelectedStudent(null);
            return;
        }

        const unsub = onSnapshot(collection(db, 'playground_participants'), (snap) => {
            const parts = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.score || 0) - (a.score || 0))
                .map((p, i) => ({ ...p, rank: i + 1 }));
            setParticipants(parts);

            if (selectedStudent) {
                const updated = parts.find(p => p.id === selectedStudent.id);
                if (updated) setSelectedStudent(updated);
            }
        });

        return () => unsub();
    }, [isMatchRunning, selectedStudent?.id]);

    // 3. Load Next Eligible Upcoming Event (for empty live state)
    useEffect(() => {
        const unsub = onSnapshot(collection(db, 'events'), (snap) => {
            const now = Date.now();
            const eventsList = snap.docs.map(d => ({ id: d.id, ...d.data() }));

            const upcoming = eventsList
                .filter(e => {
                    if (e.published === false) return false;
                    if (e.status === 'completed' || e.status === 'cancelled') return false;
                    if (!e.eventDate) return false;
                    const eventDateTime = new Date(`${e.eventDate}T${e.eventTime || '00:00'}`).getTime();
                    return !isNaN(eventDateTime) && eventDateTime >= (now - 30 * 60 * 1000);
                })
                .sort((a, b) => {
                    const timeA = new Date(`${a.eventDate}T${a.eventTime || '00:00'}`).getTime();
                    const timeB = new Date(`${b.eventDate}T${b.eventTime || '00:00'}`).getTime();
                    return timeA - timeB;
                });

            setNextEvent(upcoming[0] || null);
        });
        return () => unsub();
    }, []);

    // 4. Live Countdown for Next Event
    useEffect(() => {
        if (!nextEvent?.eventDate) return;
        const targetMs = new Date(`${nextEvent.eventDate}T${nextEvent.eventTime || '00:00'}`).getTime();

        const updateCountdown = () => {
            const now = Date.now();
            const diff = targetMs - now;
            if (diff <= 0) {
                setEventCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0 });
            } else {
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                setEventCountdown({ days, hours, minutes, seconds, totalMs: diff });
            }
        };

        updateCountdown();
        const timer = setInterval(updateCountdown, 1000);
        return () => clearInterval(timer);
    }, [nextEvent]);

    // 5. Load Completed Prize Competitions for History Tab
    useEffect(() => {
        setLoadingHistory(true);
        const q = query(
            collection(db, 'competitions'),
            where('isPrizeCompetition', '==', true),
            where('status', '==', 'completed'),
            limit(50)
        );

        const unsub = onSnapshot(q, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || ''));
            setCompletedPrizeComps(list);
            setLoadingHistory(false);
        }, (err) => {
            console.error('Error fetching prize history:', err);
            const fallbackQ = query(collection(db, 'competitions'), where('isPrizeCompetition', '==', true), limit(50));
            getDocs(fallbackQ).then(snap => {
                const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                    .filter(c => c.status === 'completed' || c.status === 'ended')
                    .sort((a, b) => (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || ''));
                setCompletedPrizeComps(list);
                setLoadingHistory(false);
            }).catch(() => setLoadingHistory(false));
        });

        return () => unsub();
    }, []);

    // Load specific competition results modal
    const handleOpenResults = async (comp) => {
        setViewingCompResults(comp);
        try {
            const partSnap = await getDocs(collection(db, 'competitions', comp.id, 'participants'));
            const parts = partSnap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.score || 0) - (a.score || 0))
                .map((p, idx) => ({ ...p, rank: idx + 1 }));
            setCompResultParticipants(parts);
        } catch (err) {
            console.error('Error loading comp participants:', err);
        }
    };

    const topWpm = participants.length > 0 ? Math.max(...participants.map(p => p.wpm || 0)) : 0;
    const avgWpm = participants.length > 0
        ? Math.round(participants.reduce((s, p) => s + (p.wpm || 0), 0) / participants.length)
        : 0;
    const avgAcc = participants.length > 0
        ? Math.round(participants.reduce((s, p) => s + (p.accuracy || 0), 0) / participants.length)
        : 0;

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1200px' }}>
            <Seo
                title="Watch Live Typing Competitions | Real-Time Stats"
                description="Watch real-time live typing competitions on Z Typers. See top typists compete for accuracy, speed, and prize awards."
                canonicalUrl="/live"
            />

            {/* Header with Navigation Tabs */}
            <div className="page-header" style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <FiRadio style={{ color: isMatchRunning ? 'var(--accent-danger)' : 'inherit' }} />
                            Live Tournament Arena
                        </h1>
                        <p className="page-subtitle">Watch official typing competitions live in real-time or explore upcoming tournaments & championship history</p>
                    </div>

                    {/* Tab Selector */}
                    <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-input)', padding: '4px', borderRadius: 'var(--radius-lg)' }}>
                        <button
                            onClick={() => setActiveTab('live')}
                            className={`btn btn-sm ${activeTab === 'live' ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <FiRadio /> LIVE {isMatchRunning && <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444', animation: 'pulse 1.5s infinite' }} />}
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`btn btn-sm ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'}`}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <FiList /> HISTORY ({completedPrizeComps.length})
                        </button>
                    </div>
                </div>
            </div>

            {/* ════════════════════ TAB 1: LIVE ARENA / NEXT EVENT ════════════════════ */}
            {activeTab === 'live' && (
                <>
                    {isMatchRunning ? (
                        /* 🟢 ACTIVE COMPETITION FOUND → SHOW LIVE UI */
                        <>
                            {/* Live Banner */}
                            <div className="live-banner" style={{ marginBottom: '24px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div className="live-pulse" />
                                    <span style={{ fontWeight: 800, fontSize: '18px' }}>
                                        {isCountdown ? '⏳ MATCH COUNTDOWN IN PROGRESS...' : '🔴 LIVE NOW!'}
                                    </span>
                                </div>
                                <span style={{ fontSize: '14px', fontWeight: 700 }}>
                                    {settings?.competitionTitle || 'Active Championship'} • {participants.length} Contenders
                                </span>
                            </div>

                            {/* Stats Cards */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                                {[
                                    { icon: <FiUsers size={20} />, value: participants.length, label: 'Total Contenders', color: '#7c3aed' },
                                    { icon: <FiCheckCircle size={20} />, value: participants.filter(p => p.finished).length, label: 'Completed', color: '#10b981' },
                                    { icon: <FiClock size={20} />, value: participants.filter(p => !p.finished).length, label: 'Typing / Pending', color: '#f59e0b' },
                                    { icon: <FiZap size={20} />, value: `${topWpm} WPM`, label: 'Top Velocity', color: '#2563eb' },
                                    { icon: <FiTarget size={20} />, value: `${participants.length > 0 ? Math.max(0, ...participants.map(p => p.accuracy || 0)) : 0}%`, label: 'Best Accuracy', color: '#059669' },
                                    { icon: <FiAward size={20} />, value: `${avgWpm} WPM`, label: 'Average Speed', color: '#d97706' },
                                ].map((s, i) => (
                                    <div key={i} className="glass-card" style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 18px' }}>
                                        <div style={{
                                            width: '40px', height: '40px', borderRadius: 'var(--radius-md)',
                                            background: `${s.color}15`, color: s.color, display: 'flex', alignItems: 'center', justifyContent: 'center'
                                        }}>{s.icon}</div>
                                        <div>
                                            <div className="stat-value" style={{ fontSize: '20px', fontWeight: 800 }}>{s.value}</div>
                                            <div className="stat-label" style={{ fontSize: '11px', fontWeight: 600 }}>{s.label}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Live Podium */}
                            {participants.length >= 3 && (
                                <div className="podium" style={{ marginBottom: '28px' }}>
                                    {[1, 0, 2].map(idx => {
                                        const p = participants[idx];
                                        if (!p) return null;
                                        const places = ['first', 'second', 'third'];
                                        const emojis = ['🥇', '🥈', '🥉'];
                                        return (
                                            <div key={idx} className="podium-place" onClick={() => setSelectedStudent(p)} style={{ cursor: 'pointer' }}>
                                                <div className="avatar" style={{ fontSize: '16px' }}>{p.name?.charAt(0)?.toUpperCase() || '?'}</div>
                                                <div style={{ fontWeight: 700, fontSize: '14px', textAlign: 'center' }}>{p.name}</div>
                                                <div className={`podium-block ${places[idx]}`}>
                                                    <div style={{ fontSize: '28px' }}>{emojis[idx]}</div>
                                                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, marginTop: '4px' }}>{p.wpm || 0}</div>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>WPM</div>
                                                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: 'var(--rank-gold)' }}>{p.score || 0} pts</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {/* Live Leaderboard Table */}
                            <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--bg-glass-border)' }}>
                                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '15px' }}>Live Leaderboard</h3>
                                </div>
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Rank</th>
                                            <th>Student</th>
                                            <th>WPM</th>
                                            <th>Accuracy</th>
                                            <th>Score</th>
                                            <th>Progress</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {participants.map(p => (
                                            <tr key={p.id} onClick={() => setSelectedStudent(p)} style={{ cursor: 'pointer' }}>
                                                <td style={{ fontWeight: 800 }}>
                                                    {p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `#${p.rank}`}
                                                </td>
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <div className="avatar" style={{ width: '28px', height: '28px', fontSize: '11px' }}>{p.name?.[0]}</div>
                                                        <span style={{ fontWeight: 700 }}>{p.name}</span>
                                                    </div>
                                                </td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--accent-primary)' }}>{p.wpm || 0}</td>
                                                <td style={{ fontFamily: 'var(--font-mono)' }}>{p.accuracy || 0}%</td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--rank-gold)' }}>{p.score || 0}</td>
                                                <td style={{ width: '120px' }}>
                                                    <div style={{ height: '6px', background: 'var(--bg-glass-border)', borderRadius: '3px' }}>
                                                        <div style={{ width: `${p.progress || 0}%`, height: '100%', background: 'var(--accent-gradient)', borderRadius: '3px' }} />
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    ) : (
                        /* 🔴 NO ACTIVE COMPETITION → NO LEADERBOARD / PODIUM / PARTICIPANTS → SHOW NEXT ELIGIBLE EVENT */
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            {nextEvent ? (
                                <div className="glass-card" style={{
                                    padding: '36px 28px', textAlign: 'center',
                                    border: '2px solid rgba(251,191,36,0.3)',
                                    background: 'linear-gradient(180deg, rgba(251,191,36,0.06) 0%, rgba(15,23,42,0.6) 100%)',
                                    position: 'relative', overflow: 'hidden'
                                }}>
                                    <div style={{
                                        display: 'inline-flex', alignItems: 'center', gap: '6px',
                                        padding: '4px 14px', borderRadius: 'var(--radius-full)',
                                        background: 'rgba(251,191,36,0.15)', color: 'var(--rank-gold)',
                                        fontWeight: 800, fontSize: '12px', marginBottom: '14px', textTransform: 'uppercase'
                                    }}>
                                        ⏳ Next Upcoming Championship
                                    </div>

                                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 900, marginBottom: '8px' }}>
                                        🏆 {nextEvent.title}
                                    </h2>

                                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '520px', margin: '0 auto 24px', lineHeight: 1.5 }}>
                                        {nextEvent.description || 'Register now to participate in this upcoming official typing championship and win certified prize awards.'}
                                    </p>

                                    {/* Countdown Clock */}
                                    <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
                                        {[
                                            { label: 'Days', value: String(eventCountdown.days).padStart(2, '0') },
                                            { label: 'Hours', value: String(eventCountdown.hours).padStart(2, '0') },
                                            { label: 'Minutes', value: String(eventCountdown.minutes).padStart(2, '0') },
                                            { label: 'Seconds', value: String(eventCountdown.seconds).padStart(2, '0') },
                                        ].map((c, i) => (
                                            <div key={i} style={{
                                                padding: '14px 18px', minWidth: '80px',
                                                background: 'var(--bg-card)', borderRadius: 'var(--radius-md)',
                                                border: '1px solid var(--bg-glass-border)',
                                            }}>
                                                <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 900, color: 'var(--accent-primary)' }}>
                                                    {c.value}
                                                </div>
                                                <div style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginTop: '2px' }}>
                                                    {c.label}
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Event Details Grid */}
                                    <div style={{
                                        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px',
                                        maxWidth: '780px', margin: '0 auto 28px', textAlign: 'left'
                                    }}>
                                        <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <FiDollarSign style={{ color: 'var(--accent-success)' }} /> PRIZE POOL
                                            </div>
                                            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-success)', marginTop: '2px' }}>
                                                ₹{nextEvent.prize || 0}
                                            </div>
                                        </div>

                                        <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <FiCalendar style={{ color: 'var(--accent-primary)' }} /> DATE & TIME
                                            </div>
                                            <div style={{ fontSize: '15px', fontWeight: 800, marginTop: '4px' }}>
                                                {nextEvent.eventDate} {nextEvent.eventTime ? `at ${nextEvent.eventTime}` : ''}
                                            </div>
                                        </div>

                                        <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <FiClock style={{ color: 'var(--accent-secondary)' }} /> DURATION
                                            </div>
                                            <div style={{ fontSize: '15px', fontWeight: 800, marginTop: '4px' }}>
                                                {nextEvent.duration ? `${nextEvent.duration}s` : '60s'} Match
                                            </div>
                                        </div>

                                        <div style={{ padding: '12px 16px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <FiAward style={{ color: 'var(--rank-gold)' }} /> ENTRY FEE
                                            </div>
                                            <div style={{ fontSize: '15px', fontWeight: 800, marginTop: '4px', color: Number(nextEvent.entryFee) > 0 ? 'var(--text-primary)' : 'var(--accent-success)' }}>
                                                {Number(nextEvent.entryFee) > 0 ? `₹${nextEvent.entryFee}` : 'Free Entry'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                        <Link to="/events" className="btn btn-primary btn-lg" style={{ padding: '12px 28px', fontSize: '15px' }}>
                                            <FiPlay /> Join / Register for Championship
                                        </Link>
                                        <Link to="/playground" className="btn btn-secondary btn-lg" style={{ padding: '12px 28px', fontSize: '15px' }}>
                                            Live Practice Arena <FiArrowRight />
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                /* When even no upcoming scheduled events exist */
                                <div className="glass-card" style={{ textAlign: 'center', padding: '64px 24px' }}>
                                    <div style={{ fontSize: '56px', marginBottom: '16px' }}>📺</div>
                                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, marginBottom: '8px' }}>
                                        No Competition Live
                                    </h2>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '480px', margin: '0 auto 24px', lineHeight: 1.6 }}>
                                        Currently there is no live typing competition in progress. Check back soon or browse certified championship history.
                                    </p>
                                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                        <button onClick={() => setActiveTab('history')} className="btn btn-primary">
                                            <FiList /> View Competition History
                                        </button>
                                        <Link to="/playground" className="btn btn-secondary">
                                            <FiPlay /> Go to Playground
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}

            {/* ════════════════════ TAB 2: PRIZE COMPETITION HISTORY ════════════════════ */}
            {activeTab === 'history' && (
                <div>
                    {loadingHistory ? (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading certified championship history...</div>
                    ) : completedPrizeComps.length === 0 ? (
                        <div className="glass-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                            <div style={{ fontSize: '40px', marginBottom: '12px' }}>🏆</div>
                            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '18px' }}>No Completed Prize Competitions Yet</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px' }}>
                                Once prize tournaments conclude, their authoritative rankings and results will appear here.
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '18px' }}>
                            {completedPrizeComps.map(c => {
                                const prizePool = c.prize || (c.financialSnapshot ? paiseToRupees(c.financialSnapshot.prizePoolPaise) : 0);
                                const partCount = c.financialSnapshot ? c.financialSnapshot.participantCount : (c.totalParticipants || c.selectedStudentIds?.length || 0);

                                return (
                                    <div key={c.id} className="glass-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '17px', margin: 0 }}>
                                                    🏆 {c.title}
                                                </h3>
                                                <span style={{ padding: '2px 8px', borderRadius: 'var(--radius-full)', background: 'rgba(16,185,129,0.15)', color: 'var(--accent-success)', fontSize: '11px', fontWeight: 800 }}>
                                                    Completed
                                                </span>
                                            </div>

                                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '10px' }}>
                                                <div>📅 {c.date || c.createdAt?.split('T')[0] || 'Recent'}</div>
                                                <div>🎯 Difficulty: <strong>{c.difficulty || 'Medium'}</strong></div>
                                                <div>👥 Participants: <strong>{partCount}</strong></div>
                                                <div style={{ color: 'var(--accent-success)', fontWeight: 800, fontSize: '14px', marginTop: '4px' }}>
                                                    Prize Pool: ₹{prizePool}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <button
                                                onClick={() => handleOpenResults(c)}
                                                className="btn btn-secondary btn-sm"
                                                style={{ flex: 1, justifyContent: 'center' }}>
                                                <FiEye /> View Results
                                            </button>
                                            <Link
                                                to={`/results/${c.id}`}
                                                className="btn btn-primary btn-sm"
                                                style={{ flex: 1, justifyContent: 'center' }}>
                                                Full Podium <FiArrowRight />
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ════════════════════ RESULTS DRAWER / MODAL ════════════════════ */}
            {viewingCompResults && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
                }}>
                    <div className="glass-card" style={{ maxWidth: '640px', width: '100%', maxHeight: '85vh', overflowY: 'auto', padding: '28px', position: 'relative' }}>
                        <button onClick={() => setViewingCompResults(null)} className="btn-icon" style={{ position: 'absolute', right: '16px', top: '16px' }}>
                            <FiX size={20} />
                        </button>

                        <div style={{ marginBottom: '18px' }}>
                            <span style={{ fontSize: '11px', fontWeight: 800, color: 'var(--rank-gold)', textTransform: 'uppercase' }}>
                                Certified Championship Results
                            </span>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '22px', margin: '4px 0 0 0' }}>
                                🏆 {viewingCompResults.title}
                            </h2>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '14px', marginTop: '6px' }}>
                                <span>📅 {viewingCompResults.date}</span>
                                <span>Prize Pool: <strong style={{ color: 'var(--accent-success)' }}>₹{viewingCompResults.prize || 0}</strong></span>
                            </div>
                        </div>

                        {/* Rankings Table */}
                        <div style={{ border: '1px solid var(--bg-glass-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: '20px' }}>
                            <table className="data-table" style={{ fontSize: '12px' }}>
                                <thead>
                                    <tr>
                                        <th>Rank</th>
                                        <th>Student</th>
                                        <th>Speed</th>
                                        <th>Accuracy</th>
                                        <th>Score</th>
                                        <th>Prize</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {compResultParticipants.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                                                Loading or no recorded participant runs.
                                            </td>
                                        </tr>
                                    ) : (
                                        compResultParticipants.map(p => (
                                            <tr key={p.id} onClick={() => setSelectedStudent(p)} style={{ cursor: 'pointer' }}>
                                                <td style={{ fontWeight: 800 }}>
                                                    {p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `#${p.rank}`}
                                                </td>
                                                <td style={{ fontWeight: 700 }}>{p.name}</td>
                                                <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', fontWeight: 700 }}>{p.wpm} WPM</td>
                                                <td style={{ fontFamily: 'var(--font-mono)' }}>{p.accuracy}%</td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--rank-gold)' }}>{p.score}</td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: p.prize > 0 ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                                                    {p.prize > 0 ? `₹${p.prize}` : '₹0'}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <Link to={`/results/${viewingCompResults.id}`} className="btn btn-primary btn-sm">
                                Open Official Results Page
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            {/* ════════════════════ STUDENT DETAIL MODAL ════════════════════ */}
            {selectedStudent && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 1100,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
                }}>
                    <div className="glass-card" style={{ maxWidth: '440px', width: '100%', padding: '24px', position: 'relative' }}>
                        <button onClick={() => setSelectedStudent(null)} className="btn-icon" style={{ position: 'absolute', right: '14px', top: '14px' }}>
                            <FiX size={18} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
                            <div className="avatar avatar-lg" style={{ fontSize: '20px' }}>
                                {selectedStudent.name?.[0]?.toUpperCase()}
                            </div>
                            <div>
                                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '18px', margin: 0 }}>
                                    {selectedStudent.name}
                                </h3>
                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span>Rank #{selectedStudent.rank || 1}</span>
                                    <span>•</span>
                                    <span style={{ color: 'var(--accent-success)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                        <FiShield /> Verified
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="grid-3" style={{ gap: '10px', marginBottom: '16px' }}>
                            <div style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>SPEED</div>
                                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>{selectedStudent.wpm || 0}</div>
                            </div>
                            <div style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>ACCURACY</div>
                                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--accent-success)', fontFamily: 'var(--font-mono)' }}>{selectedStudent.accuracy || 0}%</div>
                            </div>
                            <div style={{ textAlign: 'center', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700 }}>PRIZE</div>
                                <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--rank-gold)', fontFamily: 'var(--font-mono)' }}>
                                    {selectedStudent.prize ? `₹${selectedStudent.prize}` : '₹0'}
                                </div>
                            </div>
                        </div>

                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px', padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)' }}>
                            <div>Mistakes: <strong>{selectedStudent.mistakes || 0}</strong></div>
                            <div>Backspaces: <strong>{selectedStudent.backspaceCount || 0}</strong></div>
                            <div>Status: <strong style={{ color: 'var(--accent-success)' }}>Run Verified</strong></div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
