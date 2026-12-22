import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, query, where, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link } from 'react-router-dom';
import {
    FiAward, FiZap, FiUsers, FiDollarSign, FiCalendar,
    FiSearch, FiX, FiEye
} from 'react-icons/fi';
import Seo from '../components/Seo';

export default function Winners() {
    const [winners, setWinners] = useState([]);
    const [competitions, setCompetitions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterRank, setFilterRank] = useState('All');
    const [filterYear, setFilterYear] = useState('All');
    const [selectedCompDetails, setSelectedCompDetails] = useState(null);

    useEffect(() => {
        const q = query(
            collection(db, 'winners'),
            where('winnerPublished', '==', true),
            limit(250)
        );

        const unsub = onSnapshot(q, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.resultDate || b.date || b.createdAt || '').localeCompare(a.resultDate || a.date || a.createdAt || ''));
            setWinners(list);
            setLoading(false);
        }, () => {
            const fallbackQ = query(collection(db, 'winners'), where('winnerStatus', '==', 'published'), limit(250));
            onSnapshot(fallbackQ, (snap) => {
                const list = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                    .sort((a, b) => (b.resultDate || b.date || b.createdAt || '').localeCompare(a.resultDate || a.date || a.createdAt || ''));
                setWinners(list);
                setLoading(false);
            }, () => setLoading(false));
        });

        const compQ = query(collection(db, 'competitions'), where('winnerPublished', '==', true), limit(100));
        const unsubComp = onSnapshot(compQ, (snap) => {
            setCompetitions(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        });

        return () => { unsub(); unsubComp(); };
    }, []);

    const stats = useMemo(() => {
        if (!winners.length) {
            return { totalCompetitions: 0, totalWinners: 0, bestWpm: 0, totalPrizes: 0 };
        }
        const compIds = new Set(winners.map(w => w.competitionId || w.competitionTitle || w.batchName));
        const bestWpm = Math.max(...winners.map(w => Number(w.wpm) || 0), 0);
        const totalPrizes = winners.reduce((acc, curr) => acc + (Number(curr.prize) || 0), 0);
        return { totalCompetitions: compIds.size, totalWinners: winners.length, bestWpm, totalPrizes };
    }, [winners]);

    const availableYears = useMemo(() => {
        const years = new Set(winners.map(w => {
            const dateStr = w.resultDate || w.date || w.createdAt;
            return dateStr ? new Date(dateStr).getFullYear().toString() : '2026';
        }));
        return ['All', ...Array.from(years)];
    }, [winners]);

    const filteredWinners = useMemo(() => {
        return winners.filter(w => {
            const studentName = (w.studentNameSnapshot || w.studentName || w.name || '').toLowerCase();
            const compTitle = (w.competitionTitle || w.batchName || '').toLowerCase();
            if (!studentName.includes(search.toLowerCase()) && !compTitle.includes(search.toLowerCase())) return false;
            if (filterRank !== 'All' && String(w.rank || 1) !== filterRank) return false;
            const dateStr = w.resultDate || w.date || w.createdAt;
            const itemYear = dateStr ? new Date(dateStr).getFullYear().toString() : '2026';
            if (filterYear !== 'All' && itemYear !== filterYear) return false;
            return true;
        });
    }, [winners, search, filterRank, filterYear]);

    const groupedByComp = useMemo(() => {
        const map = new Map();
        filteredWinners.forEach(w => {
            const key = w.competitionId || w.competitionTitle || 'Championship';
            if (!map.has(key)) {
                const compDoc = competitions.find(c => c.id === w.competitionId);
                map.set(key, {
                    competitionId: w.competitionId,
                    title: w.competitionTitle || compDoc?.title || 'Typing Championship',
                    date: w.resultDate || w.date || compDoc?.date || w.createdAt,
                    difficulty: w.difficulty || compDoc?.difficulty || 'Medium',
                    payoutDate: w.payoutDate || compDoc?.payoutDate || null,
                    allContenders: w.allContendersSnapshot || compDoc?.allContendersSnapshot || [],
                    winners: [],
                });
            }
            map.get(key).winners.push(w);
        });
        map.forEach(comp => comp.winners.sort((a, b) => (a.rank || 1) - (b.rank || 1)));
        return Array.from(map.values());
    }, [filteredWinners, competitions]);

    const handleOpenMoreDetails = (comp) => {
        const contenders = comp.allContenders?.length ? comp.allContenders : comp.winners;
        setSelectedCompDetails({ ...comp, contenders });
    };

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
        if (rank === 1) return { label: '#1 Champion', color: '#b45309', bg: 'rgba(217,119,6,0.14)', border: 'rgba(217,119,6,0.32)' };
        if (rank === 2) return { label: '#2 Runner-Up', color: 'var(--text-secondary)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' };
        if (rank === 3) return { label: '#3 Third Place', color: '#92400e', bg: 'rgba(146,64,14,0.12)', border: 'rgba(146,64,14,0.28)' };
        return { label: `#${rank}`, color: 'var(--text-muted)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' };
    };

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1160px', padding: '32px 20px 64px' }}>
            <Seo
                title="Champions Hall of Fame | Z Typers"
                description="Verified competition winners, rankings, and prize disbursements on Z Typers."
                canonicalUrl="/winners"
            />

            {/* Header */}
            <div style={{
                paddingBottom: '22px', marginBottom: '24px',
                borderBottom: '1px solid var(--bg-glass-border)',
            }}>
                <div style={{ fontSize: '12px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '6px' }}>
                    Official Records
                </div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                    Hall of Fame &amp; Winners
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', marginTop: '6px', maxWidth: '560px', lineHeight: 1.55 }}>
                    Verified tournament champions, final standings, and official prize payouts.
                </p>
            </div>

            {/* KPI Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                {[
                    { label: 'Published Tournaments', value: stats.totalCompetitions, icon: <FiAward size={18} /> },
                    { label: 'Official Winners', value: stats.totalWinners, icon: <FiUsers size={18} /> },
                    { label: 'Record Speed', value: `${stats.bestWpm} WPM`, icon: <FiZap size={18} /> },
                    { label: 'Total Prize Pool', value: `₹${stats.totalPrizes.toLocaleString('en-IN')}`, icon: <FiDollarSign size={18} /> },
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

            {/* Filters */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '24px' }}>
                <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '420px' }}>
                    <FiSearch size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        placeholder="Search by winner or tournament name..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        style={{ ...inputStyle, width: '100%', paddingLeft: '36px' }}
                    />
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <select value={filterRank} onChange={e => setFilterRank(e.target.value)} style={{ ...inputStyle, minWidth: '132px', cursor: 'pointer' }}>
                        <option value="All">All Ranks</option>
                        <option value="1">1st Place</option>
                        <option value="2">2nd Place</option>
                        <option value="3">3rd Place</option>
                    </select>
                    <select value={filterYear} onChange={e => setFilterYear(e.target.value)} style={{ ...inputStyle, minWidth: '116px', cursor: 'pointer' }}>
                        {availableYears.map(y => (
                            <option key={y} value={y}>{y === 'All' ? 'All Years' : y}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Showcase */}
            {loading ? (
                <div style={{ ...cardStyle, padding: '56px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading verified championship records...
                </div>
            ) : groupedByComp.length === 0 ? (
                <div style={{ ...cardStyle, padding: '60px 24px', textAlign: 'center' }}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '12px', margin: '0 auto 14px',
                        background: 'var(--bg-input)', color: 'var(--accent-primary)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <FiAward size={22} />
                    </div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: '20px', color: 'var(--text-primary)', marginBottom: '8px' }}>
                        No Published Winners Yet
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '420px', margin: '0 auto 20px', lineHeight: 1.55 }}>
                        Once admins publish official tournament results, verified winners and prize payouts will appear here.
                    </p>
                    <Link to="/events" className="btn btn-primary">View Active Events</Link>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {groupedByComp.map((comp, idx) => {
                        const firstWinner = comp.winners.find(w => w.rank === 1) || comp.winners[0];
                        const totalContendersCount = comp.allContenders?.length || comp.winners.length;

                        return (
                            <section key={idx} style={{ ...cardStyle, padding: '24px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
                                    <div>
                                        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '20px', margin: 0, color: 'var(--text-primary)' }}>
                                            {comp.title}
                                        </h2>
                                        <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginTop: '6px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                                <FiCalendar size={13} /> {comp.date ? new Date(comp.date).toLocaleDateString('en-IN') : 'TBA'}
                                            </span>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                                <FiZap size={13} /> {comp.difficulty}
                                            </span>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                                <FiUsers size={13} /> {totalContendersCount} Contenders
                                            </span>
                                        </div>
                                    </div>

                                    {comp.payoutDate && (
                                        <div style={{
                                            padding: '7px 12px', borderRadius: '10px',
                                            background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                                            textAlign: 'right',
                                        }}>
                                            <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500, textTransform: 'uppercase' }}>Payout Date</div>
                                            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--accent-success)', fontFamily: 'var(--font-mono)' }}>
                                                {new Date(comp.payoutDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {firstWinner && (
                                    <div style={{
                                        padding: '18px 20px', borderRadius: '12px',
                                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px',
                                        marginBottom: '16px',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                            <div style={{
                                                width: '48px', height: '48px', borderRadius: '12px',
                                                background: 'var(--accent-primary)', color: '#fff',
                                                fontSize: '19px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                {(firstWinner.name || firstWinner.studentNameSnapshot || 'W')[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <span style={{
                                                    display: 'inline-block', padding: '2px 8px', borderRadius: '999px', fontSize: '11px', fontWeight: 500,
                                                    color: rankBadge(1).color, background: rankBadge(1).bg, border: `1px solid ${rankBadge(1).border}`,
                                                    marginBottom: '4px',
                                                }}>
                                                    1st Place Champion
                                                </span>
                                                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '18px', color: 'var(--text-primary)' }}>
                                                    {firstWinner.name || firstWinner.studentNameSnapshot}
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                                                    ID: {firstWinner.studentId || firstWinner.id}
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>SPEED</div>
                                                <div style={{ fontSize: '17px', fontWeight: 600, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>{firstWinner.wpm} WPM</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>ACCURACY</div>
                                                <div style={{ fontSize: '17px', fontWeight: 600, color: 'var(--accent-success)', fontFamily: 'var(--font-mono)' }}>{firstWinner.accuracy}%</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>SCORE</div>
                                                <div style={{ fontSize: '17px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{firstWinner.score}</div>
                                            </div>
                                            {Number(firstWinner.prize) > 0 && (
                                                <div style={{ paddingLeft: '14px', borderLeft: '1px solid var(--bg-glass-border)', textAlign: 'center' }}>
                                                    <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>PRIZE</div>
                                                    <div style={{ fontSize: '18px', fontWeight: 600, color: 'var(--accent-success)', fontFamily: 'var(--font-mono)' }}>₹{firstWinner.prize}</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '12px', borderTop: '1px solid var(--bg-glass-border)' }}>
                                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                        {comp.winners.length > 1 && comp.winners.slice(1, 3).map(w => `#${w.rank} ${w.name} (${w.wpm} WPM)`).join(' • ')}
                                    </div>
                                    <button type="button" onClick={() => handleOpenMoreDetails(comp)} className="btn btn-primary btn-sm" style={{ height: '38px', padding: '0 16px' }}>
                                        <FiEye size={14} /> View Full Standings ({totalContendersCount})
                                    </button>
                                </div>
                            </section>
                        );
                    })}
                </div>
            )}

            {/* Full Standings Modal */}
            {selectedCompDetails && (
                <div
                    className="modal-overlay"
                    onClick={() => setSelectedCompDetails(null)}
                    style={{ background: 'rgba(15,23,42,0.62)', backdropFilter: 'blur(4px)', padding: '20px' }}
                >
                    <div onClick={e => e.stopPropagation()} style={{
                        maxWidth: '820px', width: '100%', maxHeight: '88vh', display: 'flex', flexDirection: 'column',
                        ...cardStyle, padding: '24px', boxShadow: 'var(--shadow-lg)',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '16px' }}>
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '20px', margin: 0, color: 'var(--text-primary)' }}>
                                    {selectedCompDetails.title} — Full Leaderboard
                                </h2>
                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                                    Official standings and prize records
                                </p>
                            </div>
                            <button type="button" onClick={() => setSelectedCompDetails(null)} className="btn btn-secondary btn-sm" style={{ padding: '6px' }}>
                                <FiX size={16} />
                            </button>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', border: '1px solid var(--bg-glass-border)', borderRadius: '10px' }}>
                            <table className="data-table" style={{ fontSize: '13px', width: '100%' }}>
                                <thead>
                                    <tr>
                                        <th style={{ width: '90px' }}>Rank</th>
                                        <th>Participant</th>
                                        <th>Speed</th>
                                        <th>Accuracy</th>
                                        <th>Score</th>
                                        <th>Prize</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedCompDetails.contenders.map((c, i) => {
                                        const rank = c.rank || i + 1;
                                        const rb = rankBadge(rank);
                                        return (
                                            <tr key={i}>
                                                <td>
                                                    <span style={{
                                                        display: 'inline-block', padding: '2px 8px', borderRadius: '6px',
                                                        fontSize: '11.5px', fontWeight: 500, fontFamily: 'var(--font-mono)',
                                                        color: rb.color, background: rb.bg, border: `1px solid ${rb.border}`,
                                                    }}>
                                                        #{rank}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{c.name || c.studentNameSnapshot}</div>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{c.studentId || c.id || '—'}</div>
                                                </td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 500, color: 'var(--accent-primary)' }}>{c.wpm} WPM</td>
                                                <td style={{ fontFamily: 'var(--font-mono)' }}>{c.accuracy}%</td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>{c.score}</td>
                                                <td>
                                                    {Number(c.prize) > 0
                                                        ? <span style={{ fontWeight: 500, color: 'var(--accent-success)', fontFamily: 'var(--font-mono)' }}>₹{c.prize}</span>
                                                        : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                            <button type="button" onClick={() => setSelectedCompDetails(null)} className="btn btn-primary">Close</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
