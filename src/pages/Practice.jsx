import { useState, useEffect, useRef, useCallback } from 'react';
import { createTypingState, processKeystroke, updateTimerState, formatTime } from '../lib/typingEngine';
import { blockCopyPaste } from '../lib/antiCheat';
import { getShuffledParagraph, PARAGRAPH_CATEGORIES, PARAGRAPH_LENGTHS, countWords } from '../constants/theme';
import { FiZap, FiTarget, FiClock, FiRefreshCw, FiHash, FiDelete, FiAward, FiShuffle, FiSliders } from 'react-icons/fi';
import Seo from '../components/Seo';

const TIME_OPTIONS = [15, 30, 60, 120, 300];
const DIFFICULTIES = [
    { id: 'all', label: 'All Levels' },
    { id: 'easy', label: '🟢 Easy' },
    { id: 'medium', label: '🟡 Medium' },
    { id: 'hard', label: '🔴 Hard' },
];

export default function Practice() {
    const typingRef = useRef(null);
    const [selectedDuration, setSelectedDuration] = useState(60);
    const [selectedDifficulty, setSelectedDifficulty] = useState('all');
    const [selectedLength, setSelectedLength] = useState('any');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [typingState, setTypingState] = useState(() => createTypingState('', 60));

    useEffect(() => { loadNewParagraph(); }, []);

    useEffect(() => {
        const cleanup = typingRef.current ? blockCopyPaste(typingRef.current) : null;
        return () => cleanup?.();
    }, []);

    const loadNewParagraph = (customDiff, customLen, customCat) => {
        const diff = customDiff || selectedDifficulty;
        const len = customLen !== undefined ? customLen : selectedLength;
        const cat = customCat !== undefined ? customCat : selectedCategory;

        const p = getShuffledParagraph({
            difficulty: diff,
            length: len,
            category: cat,
            excludeText: typingState.paragraph,
        });

        setTypingState(createTypingState(p, selectedDuration));
    };

    const handleDurationChange = (d) => {
        setSelectedDuration(d);
        setTypingState(prev => createTypingState(prev.paragraph, d));
    };

    // Timer Interval
    useEffect(() => {
        if (typingState.status !== 'active' || !typingState.startTime) return;
        const interval = setInterval(() => {
            setTypingState(prev => updateTimerState(prev, Date.now()));
        }, 100);
        return () => clearInterval(interval);
    }, [typingState.status, typingState.startTime]);

    // Instant start
    const startTyping = () => {
        setTypingState(prev => ({
            ...prev,
            status: 'active',
            startTime: Date.now(),
            timeLeft: prev.duration,
        }));
        setTimeout(() => typingRef.current?.focus(), 50);
    };

    const handleKeyDown = useCallback((e) => {
        if (typingState.status !== 'active') return;
        if (e.key === 'Tab') { e.preventDefault(); return; }

        if (e.key === 'Backspace' || e.key.length === 1) {
            e.preventDefault();
            setTypingState(prev => processKeystroke(prev, e.key, Date.now()));
        }
    }, [typingState.status]);

    const { paragraph, status, duration, timeLeft, wpm, accuracy, score, mistakes, backspaceCount, totalTyped, charStates, charIndex } = typingState;
    const timerClass = timeLeft <= 10 ? 'danger' : timeLeft <= 30 ? 'warning' : '';

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1000px' }}>
            <Seo
                title="Practice Typing Speed Test | WPM Tracker"
                description="Improve your typing speed and accuracy for free. Test your WPM, view real-time error tracking, and become a faster typist with Z Typers."
                keywords="typing practice, typing speed test, WPM test, improve typing speed, free typing test, online typing tool, check typing speed"
                canonicalUrl="/practice"
            />
            <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 className="page-title">⌨️ Practice Arena</h1>
                    <p className="page-subtitle">Sharpen your typing velocity, test custom lengths & topics, and track real-time errors</p>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <a href="https://typingmaster2.vercel.app/" target="_blank" rel="noopener noreferrer"
                        className="btn btn-secondary" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        📖 Learn Typing
                    </a>
                    <button
                        onClick={() => loadNewParagraph()}
                        className="btn btn-primary"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800 }}
                    >
                        <FiShuffle /> 🎲 Shuffle Text
                    </button>
                </div>
            </div>

            {/* Filter & Customization Panel */}
            <div className="glass-card" style={{ padding: '16px 20px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                    {/* Duration Options */}
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginRight: '4px' }}>
                            <FiClock size={13} style={{ marginRight: '3px' }} /> TIME:
                        </span>
                        {TIME_OPTIONS.map(t => (
                            <button key={t} onClick={() => handleDurationChange(t)}
                                className={`tab ${duration === t ? 'active' : ''}`}
                                style={{ minWidth: '46px', padding: '4px 10px', fontSize: '12px' }}>
                                {t < 60 ? `${t}s` : `${t / 60}m`}
                            </button>
                        ))}
                    </div>

                    {/* Difficulty Options */}
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginRight: '4px' }}>
                            LEVEL:
                        </span>
                        {DIFFICULTIES.map(d => (
                            <button
                                key={d.id}
                                onClick={() => {
                                    setSelectedDifficulty(d.id);
                                    loadNewParagraph(d.id, undefined, undefined);
                                }}
                                className={`tab ${selectedDifficulty === d.id ? 'active' : ''}`}
                                style={{ padding: '4px 10px', fontSize: '12px' }}
                            >
                                {d.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Length & Topic Row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginTop: '12px', borderTop: '1px solid var(--bg-glass-border)', paddingTop: '12px' }}>
                    {/* Length Targets */}
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginRight: '4px' }}>
                            LENGTH:
                        </span>
                        {PARAGRAPH_LENGTHS.map(l => (
                            <button
                                key={l.id}
                                onClick={() => {
                                    setSelectedLength(l.id);
                                    loadNewParagraph(undefined, l.id, undefined);
                                }}
                                className={`tab ${selectedLength === l.id ? 'active' : ''}`}
                                style={{ padding: '4px 10px', fontSize: '11px' }}
                            >
                                {l.label}
                            </button>
                        ))}
                    </div>

                    {/* Topic Dropdown */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)' }}>TOPIC:</span>
                        <select
                            className="input"
                            style={{ padding: '4px 10px', fontSize: '12px', minWidth: '150px' }}
                            value={selectedCategory}
                            onChange={e => {
                                const newCat = e.target.value;
                                setSelectedCategory(newCat);
                                loadNewParagraph(undefined, undefined, newCat);
                            }}
                        >
                            {PARAGRAPH_CATEGORIES.map(c => (
                                <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Timer Display */}
            <div className={`timer ${timerClass}`} style={{ marginBottom: '16px', fontSize: '38px' }}>
                {status === 'active' ? formatTime(timeLeft) : status === 'ready' ? formatTime(duration) : '00:00'}
            </div>

            {/* Live Stats */}
            <div className="live-stats" style={{ marginBottom: '20px', justifyContent: 'center', display: 'flex', gap: '16px' }}>
                <div className="live-stat-item" style={{ minWidth: '100px', textAlign: 'center' }}>
                    <div className="live-stat-value" style={{ color: 'var(--accent-primary)', fontSize: '24px', fontWeight: 800 }}>{wpm}</div>
                    <div className="live-stat-label"><FiZap size={11} /> WPM</div>
                </div>
                <div className="live-stat-item" style={{ minWidth: '100px', textAlign: 'center' }}>
                    <div className="live-stat-value" style={{ color: accuracy >= 90 ? 'var(--accent-success)' : 'var(--accent-warning)', fontSize: '24px', fontWeight: 800 }}>{accuracy}%</div>
                    <div className="live-stat-label"><FiTarget size={11} /> Accuracy</div>
                </div>
                <div className="live-stat-item" style={{ minWidth: '100px', textAlign: 'center' }}>
                    <div className="live-stat-value" style={{ color: 'var(--rank-gold)', fontSize: '24px', fontWeight: 800 }}>{score}</div>
                    <div className="live-stat-label"><FiAward size={11} /> Score</div>
                </div>
            </div>

            {/* Paragraph Word Stats */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', fontSize: '12px', color: 'var(--text-muted)' }}>
                <span>📝 Text Length: <strong>{countWords(paragraph)} words</strong> ({paragraph.length} chars)</span>
                <span>{status === 'active' ? '⚡ Typing In Progress' : 'Click "Start Typing" or press any key'}</span>
            </div>

            {/* Typing Box */}
            <div
                ref={typingRef}
                tabIndex={0}
                onKeyDown={handleKeyDown}
                onClick={() => {
                    if (status === 'ready') startTyping();
                }}
                className={`typing-area glass-card ${status === 'active' ? 'active' : ''}`}
                style={{
                    minHeight: '160px',
                    padding: '24px',
                    fontSize: '19px',
                    lineHeight: '1.8',
                    fontFamily: 'var(--font-mono)',
                    cursor: status === 'ready' ? 'pointer' : 'text',
                    userSelect: 'none',
                    outline: 'none',
                    position: 'relative',
                    marginBottom: '20px',
                }}
            >
                {status === 'ready' && (
                    <div style={{
                        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: 'rgba(10, 14, 26, 0.85)', borderRadius: 'var(--radius-lg)', backdropFilter: 'blur(4px)',
                        zIndex: 2,
                    }}>
                        <button onClick={(e) => { e.stopPropagation(); startTyping(); }} className="btn btn-primary btn-lg" style={{ fontSize: '17px', padding: '14px 36px' }}>
                            <FiZap /> Start Typing
                        </button>
                    </div>
                )}

                {paragraph.split('').map((char, index) => {
                    const state = charStates[index];
                    let color = 'var(--text-muted)';
                    let bg = 'transparent';
                    if (state === 'correct') color = 'var(--typing-correct)';
                    else if (state === 'incorrect') {
                        color = 'var(--typing-incorrect)';
                        bg = 'rgba(239, 68, 68, 0.2)';
                    }

                    const isCurrent = index === charIndex;

                    return (
                        <span
                            key={index}
                            style={{
                                color,
                                backgroundColor: bg,
                                borderBottom: isCurrent ? '2px solid var(--accent-primary)' : 'none',
                                transition: 'color 0.05s',
                            }}
                        >
                            {char}
                        </span>
                    );
                })}
            </div>

            {/* Result Modal / Overlay on Finish */}
            {status === 'finished' && (
                <div className="glass-card fade-in" style={{ padding: '28px', textAlign: 'center', marginTop: '20px', border: '2px solid var(--accent-success)' }}>
                    <div style={{ fontSize: '48px', marginBottom: '10px' }}>🎉</div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '24px', marginBottom: '8px' }}>
                        Session Completed!
                    </h2>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', margin: '20px 0', flexWrap: 'wrap' }}>
                        <div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>NET SPEED</div>
                            <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--accent-primary)' }}>{wpm} WPM</div>
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ACCURACY</div>
                            <div style={{ fontSize: '28px', fontWeight: 900, color: '#10b981' }}>{accuracy}%</div>
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>MISTAKES</div>
                            <div style={{ fontSize: '28px', fontWeight: 900, color: '#ef4444' }}>{mistakes}</div>
                        </div>
                        <div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>TOTAL SCORE</div>
                            <div style={{ fontSize: '28px', fontWeight: 900, color: 'var(--rank-gold)' }}>{score}</div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                        <button onClick={() => loadNewParagraph()} className="btn btn-primary">
                            <FiShuffle /> Try Another Text
                        </button>
                        <button onClick={() => setTypingState(createTypingState(paragraph, selectedDuration))} className="btn btn-secondary">
                            <FiRefreshCw /> Retry Same Text
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
