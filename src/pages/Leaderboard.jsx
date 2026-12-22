import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { FiAward, FiZap, FiTarget, FiUsers, FiSearch, FiPlay, FiRadio } from 'react-icons/fi';
import Seo from '../components/Seo';

export default function Leaderboard() {
    const [tab, setTab] = useState('live'); // 'live' | 'alltime'
    const [liveParticipants, setLiveParticipants] = useState([]);
    const [allStudents, setAllStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('score'); // 'score' | 'wpm' | 'accuracy'
    const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'finished' | 'active'

    useEffect(() => {
        const unsubLive = onSnapshot(collection(db, 'playground_participants'), (snap) => {
            setLiveParticipants(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            setLoading(false);
        }, () => setLoading(false));

        const unsubStudents = onSnapshot(collection(db, 'students'), (snap) => {
            setAllStudents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }, () => {});

        return () => {
            unsubLive();
            unsubStudents();
        };
    }, []);

    // Switch gracefully to All-Time if live has nobody on initial load? Keep user in control, show tab badge counts.
    const rankedList = useMemo(() => {
        const source = tab === 'live'
            ? liveParticipants
            : allStudents.map(s => ({
                ...s,
                score: Math.round((Number(s.wpm) || 0) * ((Number(s.accuracy) || 0) / 100) * 10),
                progress: 100,
                finished: true,
            }));

        const sorted = [...source].sort((a, b) => {
            if (sortBy === 'wpm') return (Number(b.wpm) || 0) - (Number(a.wpm) || 0);
            if (sortBy === 'accuracy') return (Number(b.accuracy) || 0) - (Number(a.accuracy) || 0);
            return (Number(b.score) || 0) - (Number(a.score) || 0);
        });

        return sorted
            .map((p, i) => ({ ...p, rank: i + 1 }))
            .filter(p => {
                if (tab === 'live' && statusFilter === 'finished' && !p.finished) return false;
                if (tab === 'live' && statusFilter === 'active' && p.finished) return false;
                if (search.trim()) {
                    const q = search.toLowerCase();
                    const hit = (p.name || '').toLowerCase().includes(q) || (p.studentId || p.id || '').toLowerCase().includes(q);
                    if (!hit) return false;
                }
                return true;
            });
    }, [tab, liveParticipants, allStudents, sortBy, statusFilter, search]);

    const summary = useMemo(() => {
        if (rankedList.length === 0) return { total: 0, topWpm: 0, avgAcc: 0, topScore: 0 };
        const topWpm = Math.max(...rankedList.map(p => Number(p.wpm) || 0));
        const avgAcc = Math.round(rankedList.reduce((s, p) => s + (Number(p.accuracy) || 0), 0) / rankedList.length);
        const topScore = Math.max(...rankedList.map(p => Number(p.score) || 0));
        return { total: rankedList.length, topWpm, avgAcc, topScore };
    }, [rankedList]);

    const cardStyle = {
        background: 'var(--bg-secondary)',
        border: '1px solid var(--bg-glass-border)',
        borderRadius: '14px',
        boxShadow: 'var(--shadow-sm)',
    };

    const inputStyle = {
        height: '40px',
        padding: '0 12px',
        borderRadius: '10px',
        border: '1px solid var(--bg-glass-border)',
        background: 'var(--bg-secondary)',
        color: 'var(--text-primary)',
        fontSize: '13.5px',
        outline: 'none',
        boxSizing: 'border-box',
    };

    const rankBadge = (rank) => {
        if (rank === 1) return { color: '#b45309', bg: 'rgba(217,119,6,0.14)', border: 'rgba(217,119,6,0.34)' };
        if (rank === 2) return { color: 'var(--text-secondary)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' };
        if (rank === 3) return { color: '#92400e', bg: 'rgba(146,64,14,0.12)', border: 'rgba(146,64,14,0.28)' };
        return { color: 'var(--text-muted)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' };
    };

    const top3 = rankedList.slice(0, 3);

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1160px', padding: '32px 20px 64px' }}>
            <Seo
                title="Rankings & Leaderboard | Z Typers"
                description="Live typing competition rankings and all-time student leaderboard on Z Typers."
                canonicalUrl="/leaderboard"
            />

            {/* Header */}
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
                flexWrap: 'wrap', gap: '16px',
                paddingBottom: '22px', marginBottom: '24px',
                borderBottom: '1px solid var(--bg-glass-border)',
            }}>
                <div>
                    <div style={{ fontSize: '12px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '6px' }}>
                        Standings
                    </div>
                    <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                        Rankings
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', marginTop: '6px', lineHeight: 1.5 }}>
                        Compare real-time playground scores and overall student rankings.
                    </p>
                </div>

                {/* Source Tabs */}
                <div style={{
                    display: 'inline-flex', padding: '4px', borderRadius: '10px',
                    background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)', gap: '4px',
                }}>
                    <button
                        type="button"
                        onClick={() => setTab('live')}
                        style={{
                            padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                            fontSize: '13px', fontWeight: 500,
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            background: tab === 'live' ? 'var(--accent-primary)' : 'transparent',
                            color: tab === 'live' ? '#ffffff' : 'var(--text-secondary)',
                        }}
                    >
                        <FiRadio size={13} /> Live Match ({liveParticipants.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setTab('alltime')}
                        style={{
                            padding: '7px 14px', borderRadius: '8px', border: 'none', cursor: 'pointer',
                            fontSize: '13px', fontWeight: 500,
                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                            background: tab === 'alltime' ? 'var(--accent-primary)' : 'transparent',
                            color: tab === 'alltime' ? '#ffffff' : 'var(--text-secondary)',
                        }}
                    >
                        <FiUsers size={13} /> All Students ({allStudents.length})
                    </button>
                </div>
            </div>

            {/* KPI Summary Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '22px' }}>
                {[
                    { icon: <FiUsers size={18} />, label: tab === 'live' ? 'Live Participants' : 'Ranked Students', value: summary.total },
                    { icon: <FiZap size={18} />, label: 'Top Speed', value: `${summary.topWpm} WPM` },
                    { icon: <FiTarget size={18} />, label: 'Avg Accuracy', value: `${summary.avgAcc}%` },
                    { icon: <FiAward size={18} />, label: 'Top Score', value: `${summary.topScore} pts` },
                ].map((s, i) => (
                    <div key={i} style={{ ...cardStyle, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                            background: 'var(--bg-input)', color: 'var(--accent-primary)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            {s.icon}
                        </div>
                        <div>
                            <div style={{ fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.15 }}>{s.value}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500, marginTop: '2px' }}>{s.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Top 3 Podium Cards */}
            {top3.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '22px' }}>
                    {top3.map(p => {
                        const rb = rankBadge(p.rank);
                        return (
                            <div key={p.id} style={{
                                ...cardStyle,
                                padding: '20px',
                                borderColor: p.rank === 1 ? 'rgba(217,119,6,0.4)' : 'var(--bg-glass-border)',
                                display: 'flex', flexDirection: 'column', gap: '14px',
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{
                                        padding: '3px 9px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
                                        color: rb.color, background: rb.bg, border: `1px solid ${rb.border}`,
                                        fontFamily: 'var(--font-mono)',
                                    }}>
                                        #{p.rank}
                                    </span>
                                    <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                                        {p.score || 0} pts
                                    </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div style={{
                                        width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                                        background: p.rank === 1 ? 'var(--accent-primary)' : 'var(--bg-input)',
                                        color: p.rank === 1 ? '#ffffff' : 'var(--accent-primary)',
                                        fontWeight: 600, fontSize: '15px',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        {(p.name || 'S')[0].toUpperCase()}
                                    </div>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontWeight: 600, fontSize: '15.5px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {p.name || 'Student'}
                                        </div>
                                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                                            {p.studentId || p.id}
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--bg-glass-border)' }}>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>Speed</div>
                                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 600, color: 'var(--accent-primary)' }}>{p.wpm || 0} WPM</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>Accuracy</div>
                                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 600, color: 'var(--accent-success)' }}>{p.accuracy || 0}%</div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Filter Toolbar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '380px' }}>
                    <FiSearch size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        placeholder="Search participant name or ID..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ ...inputStyle, width: '100%', paddingLeft: '36px' }}
                    />
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {tab === 'live' && (
                        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...inputStyle, minWidth: '132px', cursor: 'pointer' }}>
                            <option value="all">All Statuses</option>
                            <option value="active">Typing Now</option>
                            <option value="finished">Finished</option>
                        </select>
                    )}
                    <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...inputStyle, minWidth: '138px', cursor: 'pointer' }}>
                        <option value="score">Sort: Score</option>
                        <option value="wpm">Sort: Speed (WPM)</option>
                        <option value="accuracy">Sort: Accuracy</option>
                    </select>
                </div>
            </div>

            {/* Full Rankings Table */}
            <div style={{ ...cardStyle, overflow: 'hidden' }}>
                {loading ? (
                    <div style={{ padding: '56px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading rankings...</div>
                ) : rankedList.length === 0 ? (
                    <div style={{ padding: '56px 24px', textAlign: 'center' }}>
                        <div style={{
                            width: '46px', height: '46px', borderRadius: '12px', margin: '0 auto 12px',
                            background: 'var(--bg-input)', color: 'var(--accent-primary)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <FiAward size={20} />
                        </div>
                        <h2 style={{ fontSize: '18px', fontWeight: 500, color: 'var(--text-primary)', margin: '0 0 6px' }}>
                            {tab === 'live' ? 'No active live match rankings' : 'No students found'}
                        </h2>
                        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 auto 18px', maxWidth: '380px', lineHeight: 1.55 }}>
                            {tab === 'live'
                                ? 'Switch to All Students to see overall standings, or start a session in the Playground.'
                                : 'Try clearing your search filter.'}
                        </p>
                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                            {tab === 'live' && (
                                <button type="button" onClick={() => setTab('alltime')} className="btn btn-primary btn-sm">
                                    View All Students
                                </button>
                            )}
                            <Link to="/playground" className="btn btn-secondary btn-sm">
                                <FiPlay size={13} /> Open Playground
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table className="data-table" style={{ width: '100%' }}>
                            <thead>
                                <tr>
                                    <th style={{ width: '76px' }}>Rank</th>
                                    <th>Participant</th>
                                    <th>WPM</th>
                                    <th>Accuracy</th>
                                    <th>Score</th>
                                    {tab === 'live' && <th>Mistakes</th>}
                                    {tab === 'live' && <th>Progress</th>}
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rankedList.map(p => {
                                    const rb = rankBadge(p.rank);
                                    return (
                                        <tr key={p.id}>
                                            <td>
                                                <span style={{
                                                    display: 'inline-block', padding: '2px 8px', borderRadius: '6px',
                                                    fontSize: '12px', fontWeight: 600, fontFamily: 'var(--font-mono)',
                                                    color: rb.color, background: rb.bg, border: `1px solid ${rb.border}`,
                                                }}>
                                                    #{p.rank}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.name || 'Student'}</div>
                                                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{p.studentId || p.id}</div>
                                            </td>
                                            <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 500, color: 'var(--accent-primary)' }}>{p.wpm || 0}</td>
                                            <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: (p.accuracy || 0) >= 90 ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
                                                {p.accuracy || 0}%
                                            </td>
                                            <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 500, color: 'var(--text-primary)' }}>{p.score || 0}</td>
                                            {tab === 'live' && (
                                                <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-danger)' }}>{p.mistakes || 0}</td>
                                            )}
                                            {tab === 'live' && (
                                                <td>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <div style={{ width: '64px', height: '6px', background: 'var(--bg-input)', borderRadius: '999px', overflow: 'hidden' }}>
                                                            <div style={{ width: `${Math.min(100, p.progress || 0)}%`, height: '100%', background: 'var(--accent-primary)' }} />
                                                        </div>
                                                        <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{p.progress || 0}%</span>
                                                    </div>
                                                </td>
                                            )}
                                            <td>
                                                <span style={{
                                                    fontSize: '11.5px', fontWeight: 500, padding: '3px 8px', borderRadius: '6px',
                                                    background: tab === 'live'
                                                        ? (p.finished ? 'rgba(5,150,105,0.1)' : 'rgba(37,99,235,0.1)')
                                                        : 'var(--bg-input)',
                                                    color: tab === 'live'
                                                        ? (p.finished ? 'var(--accent-success)' : 'var(--accent-primary)')
                                                        : 'var(--text-secondary)',
                                                }}>
                                                    {tab === 'live' ? (p.finished ? 'Finished' : 'Typing') : (p.status || 'Active')}
                                                </span>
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
