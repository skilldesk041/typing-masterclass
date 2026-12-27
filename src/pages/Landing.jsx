import { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { doc, onSnapshot, collection, getCountFromServer, addDoc, query, where, orderBy, limit } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import usePayment from '../hooks/usePayment';
import Seo from '../components/Seo';
import {
    FiZap, FiAward, FiShield, FiRadio, FiBarChart2, FiUsers, FiType,
    FiArrowRight, FiArrowLeft, FiUserPlus, FiActivity, FiCalendar, FiX,
    FiCheckCircle, FiClock, FiCreditCard, FiLayers, FiCopy, FiCheck,
    FiImage, FiDownload, FiRotateCcw, FiTrendingUp, FiLock
} from 'react-icons/fi';

const DEMO_SAMPLE = 'Precision and calm rhythm beat rushed typing every single time in live championships.';

const downloadEnrollmentReceipt = ({ name, phone, email, eventTitle, amount, paymentId, orderId, method }) => {
    const win = window.open('', '_blank');
    if (!win) {
        alert('Please allow popups to download your receipt.');
        return;
    }
    const date = new Date().toLocaleString('en-IN');
    win.document.write(`
        <html><head><title>Receipt - Z Typers</title>
        <style>
            body { font-family: Inter, -apple-system, sans-serif; padding: 40px 20px; background: #f8fafc; color: #0f172a; }
            .card { max-width: 540px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 28px; }
            .row { display: flex; justify-content: space-between; padding: 9px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
            .label { color: #64748b; } .val { font-weight: 600; text-align: right; }
            .total { display: flex; justify-content: space-between; padding-top: 14px; margin-top: 8px; font-size: 16px; font-weight: 800; }
        </style></head><body>
        <div class="card">
            <h2 style="margin:0 0 4px;">Z Typers</h2>
            <p style="margin:0 0 20px;color:#64748b;font-size:13px;">Official Enrollment Receipt</p>
            <div class="row"><span class="label">Name</span><span class="val">${name}</span></div>
            <div class="row"><span class="label">Phone</span><span class="val">${phone}</span></div>
            ${email ? `<div class="row"><span class="label">Email</span><span class="val">${email}</span></div>` : ''}
            <div class="row"><span class="label">Selection</span><span class="val">${eventTitle}</span></div>
            <div class="row"><span class="label">Date</span><span class="val">${date}</span></div>
            <div class="row"><span class="label">Method</span><span class="val">${method === 'razorpay' ? 'Razorpay Online' : method === 'manual_upi' ? 'Manual UPI' : 'Free / General'}</span></div>
            ${paymentId ? `<div class="row"><span class="label">Payment ID</span><span class="val">${paymentId}</span></div>` : ''}
            ${orderId ? `<div class="row"><span class="label">Order ID</span><span class="val">${orderId}</span></div>` : ''}
            <div class="total"><span>Amount</span><span>${Number(amount) > 0 ? `₹${amount}` : 'FREE'}</span></div>
        </div>
        <script>window.onload = () => window.print();</script>
        </body></html>
    `);
    win.document.close();
};

function LiveMiniDemo() {
    const [typed, setTyped] = useState('');
    const [startedAt, setStartedAt] = useState(null);
    const [currentTime, setCurrentTime] = useState(null);
    const inputRef = useRef(null);

    useEffect(() => {
        if (!startedAt) return undefined;
        const updateTime = () => setCurrentTime(Date.now());
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, [startedAt]);

    const isDone = typed.length >= DEMO_SAMPLE.length;

    const metrics = useMemo(() => {
        if (!typed.length) return { wpm: 0, acc: 100, progress: 0 };
        let correct = 0;
        for (let i = 0; i < typed.length; i++) {
            if (typed[i] === DEMO_SAMPLE[i]) correct++;
        }
        const elapsedMin = startedAt && currentTime ? Math.max((currentTime - startedAt) / 60000, 1 / 60) : 1 / 60;
        const wpm = Math.round((correct / 5) / elapsedMin);
        const acc = Math.round((correct / typed.length) * 100);
        const progress = Math.min(100, Math.round((typed.length / DEMO_SAMPLE.length) * 100));
        return { wpm, acc, progress };
    }, [typed, startedAt, currentTime]);

    const handleChange = (e) => {
        const val = e.target.value;
        if (val.length > DEMO_SAMPLE.length) return;
        if (!startedAt && val.length > 0) setStartedAt(Date.now());
        setTyped(val);
    };

    const reset = () => {
        setTyped('');
        setStartedAt(null);
        setCurrentTime(null);
        inputRef.current?.focus();
    };

    return (
        <div
            onClick={() => inputRef.current?.focus()}
            style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--bg-glass-border)',
                borderRadius: '16px',
                padding: '22px',
                boxShadow: 'var(--shadow-md)',
                cursor: 'text',
                textAlign: 'left',
            }}
        >
            {/* Card Chrome */}
            <div style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                paddingBottom: '14px', marginBottom: '16px',
                borderBottom: '1px solid var(--bg-glass-border)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: 500, color: 'var(--text-primary)' }}>
                    <FiZap size={14} style={{ color: 'var(--accent-primary)' }} />
                    <span>Interactive Speed Test</span>
                </div>
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); reset(); }}
                    aria-label="Reset demo"
                    style={{
                        display: 'inline-flex', alignItems: 'center', gap: '5px',
                        padding: '4px 10px', borderRadius: '8px', fontSize: '11.5px', fontWeight: 600,
                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                        color: 'var(--text-secondary)', cursor: 'pointer',
                    }}
                >
                    <FiRotateCcw size={12} /> Reset
                </button>
            </div>

            {/* Typing Preview */}
            <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '15.5px',
                lineHeight: 1.85,
                letterSpacing: '0.01em',
                padding: '16px',
                borderRadius: '12px',
                background: 'var(--bg-input)',
                border: '1px solid var(--bg-glass-border)',
                minHeight: '108px',
                userSelect: 'none',
                position: 'relative',
            }}>
                {DEMO_SAMPLE.split('').map((ch, i) => {
                    let color = 'var(--text-muted)';
                    let bg = 'transparent';
                    if (i < typed.length) {
                        if (typed[i] === ch) color = 'var(--accent-success)';
                        else { color = 'var(--accent-danger)'; bg = 'rgba(220,38,38,0.12)'; }
                    } else if (i === typed.length) {
                        color = 'var(--text-primary)';
                        bg = 'rgba(37,99,235,0.18)';
                    }
                    return (
                        <span key={i} style={{ color, background: bg, borderRadius: '2px' }}>
                            {ch}
                        </span>
                    );
                })}
                <input
                    ref={inputRef}
                    type="text"
                    value={typed}
                    onChange={handleChange}
                    aria-label="Start typing demo"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    style={{ position: 'absolute', opacity: 0, inset: 0, width: '100%', height: '100%', cursor: 'text' }}
                />
            </div>

            {/* Progress Bar */}
            <div style={{ height: '4px', background: 'var(--bg-input)', borderRadius: '999px', overflow: 'hidden', margin: '14px 0' }}>
                <div style={{ width: `${metrics.progress}%`, height: '100%', background: 'var(--accent-primary)', transition: 'width 0.12s linear' }} />
            </div>

            {/* Live Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>SPEED</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 600, color: 'var(--accent-primary)' }}>{metrics.wpm}</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>ACCURACY</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 600, color: 'var(--accent-success)' }}>{metrics.acc}%</div>
                </div>
                <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)' }}>
                    <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>STATUS</div>
                    <div style={{ fontSize: '13.5px', fontWeight: 500, color: isDone ? 'var(--accent-success)' : 'var(--text-primary)', marginTop: '4px' }}>
                        {isDone ? 'Complete' : typed.length ? 'Typing' : 'Click to type'}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function Landing() {
    const { user, isAdmin } = useAuth();
    const adminMode = user && isAdmin && isAdmin();

    const [isLiveNow, setIsLiveNow] = useState(false);
    const [events, setEvents] = useState([]);
    const [nextEvent, setNextEvent] = useState(null);
    const [liveTop, setLiveTop] = useState([]);
    const [counts, setCounts] = useState({ students: 0, winners: 0 });

    // 3-Step Enrollment Modal State
    const [showEnrollModal, setShowEnrollModal] = useState(false);
    const [enrollStep, setEnrollStep] = useState(1);
    const [enrollForm, setEnrollForm] = useState({
        name: '',
        phone: '',
        email: '',
        city: '',
        currentSpeed: '',
        preferredLevel: 'beginner',
        utrNumber: '',
        screenshotUrl: '',
    });
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [enrollError, setEnrollError] = useState('');
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [receiptData, setReceiptData] = useState(null);

    const { isPaymentConfigured, activeGateway, paymentConfig, startRazorpayPayment, processing } = usePayment(
        selectedEvent?.instituteId || null
    );
    const selectedFee = Number(selectedEvent?.entryFee) || 0;
    const useRazorpay = Boolean(
        selectedEvent && selectedFee > 0 && isPaymentConfigured && activeGateway === 'razorpay' && paymentConfig?.keyId
    );

    const openEnroll = (preselectedEvent = null) => {
        setEnrollError('');
        setReceiptData(null);
        setSelectedEvent(preselectedEvent);
        setEnrollStep(1);
        setShowEnrollModal(true);
    };

    const closeEnroll = () => {
        if (submitting || processing) return;
        setShowEnrollModal(false);
        setEnrollError('');
    };

    // Real-time Firestore subscriptions
    useEffect(() => {
        const unsubSettings = onSnapshot(doc(db, 'settings', 'playground'), snap => {
            if (snap.exists()) {
                const s = snap.data();
                setIsLiveNow(s.status === 'active' || s.status === 'countdown');
            }
        });

        const unsubEvents = onSnapshot(query(collection(db, 'events'), where('published', '==', true), where('visibility', '==', 'public')), snap => {
            const list = snap.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(e => e.visibility !== 'private' && !['draft', 'completed', 'cancelled', 'archived'].includes(e.status))
                .sort((a, b) => (a.eventDate || '').localeCompare(b.eventDate || ''));
            setEvents(list);
            setNextEvent(list[0] || null);
        });

        const unsubLive = onSnapshot(query(collection(db, 'playground_participants'), orderBy('wpm', 'desc'), limit(4)), snap => {
            const top = snap.docs
                .map(d => ({ id: d.id, ...d.data() }));
            setLiveTop(top);
        });

        let disposed = false;
        getCountFromServer(collection(db, 'public_students')).then(snapshot => {
            if (!disposed) setCounts(prev => ({ ...prev, students: snapshot.data().count }));
        }).catch(() => {});

        const unsubWinners = onSnapshot(query(collection(db, 'winners'), where('winnerPublished', '==', true), limit(100)), snap => {
            setCounts(prev => ({ ...prev, winners: snap.size }));
        }, () => {});

        return () => {
            unsubSettings();
            unsubEvents();
            unsubLive();
            disposed = true;
            unsubWinners();
        };
    }, []);

    const handleStep1Next = (e) => {
        e.preventDefault();
        if (!enrollForm.name.trim() || !enrollForm.phone.trim()) {
            setEnrollError('Please enter your full name and phone number.');
            return;
        }
        setEnrollError('');
        setEnrollStep(2);
    };

    const handleScreenshotUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 400 * 1024) {
            setEnrollError('Payment screenshot must be 400 KB or smaller. You can enter the UTR instead.');
            e.target.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = (evt) => setEnrollForm(p => ({ ...p, screenshotUrl: evt.target.result }));
        reader.readAsDataURL(file);
    };

    const handleCopyUpi = (upiId) => {
        if (!upiId) return;
        navigator.clipboard.writeText(upiId);
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2000);
    };

    const handleFinalSubmit = async (e) => {
        e.preventDefault();
        setEnrollError('');

        if (selectedEvent && selectedFee > 0 && !useRazorpay && !enrollForm.screenshotUrl) {
            setEnrollError('Please upload your payment screenshot to complete enrollment.');
            return;
        }

        setSubmitting(true);
        try {
            const name = enrollForm.name.trim();
            const phone = enrollForm.phone.trim();
            const email = enrollForm.email.trim();
            const eventTitle = selectedEvent ? selectedEvent.title : 'General Coaching / Batch';
            let paymentId = null;
            let orderId = null;
            let paymentMethod = 'free';
            let paymentStatus = 'free';
            let status = 'confirmed';

            if (selectedEvent && selectedFee > 0 && useRazorpay) {
                const payRes = await startRazorpayPayment({
                    amount: selectedFee,
                    description: `Entry Fee - ${selectedEvent.title}`,
                    prefillName: name,
                    prefillEmail: email,
                    prefillPhone: phone,
                    metadata: { eventId: selectedEvent.id, eventTitle: selectedEvent.title },
                    instituteId: selectedEvent.instituteId || null,
                });
                paymentId = payRes.paymentId;
                orderId = payRes.orderId;
                paymentMethod = 'razorpay';
                paymentStatus = 'paid';
                status = 'confirmed';

                const payRecord = {
                    eventId: selectedEvent.id,
                    eventTitle,
                    name,
                    email,
                    phone,
                    amount: selectedFee,
                    currency: 'INR',
                    gateway: 'razorpay',
                    paymentId,
                    orderId,
                    status: 'pending',
                    createdAt: new Date().toISOString(),
                };
                if (selectedEvent.instituteId) {
                    await addDoc(collection(db, 'institutes', selectedEvent.instituteId, 'payments'), payRecord).catch(() => {});
                } else {
                    await addDoc(collection(db, 'payments'), payRecord).catch(() => {});
                }
            } else if (selectedEvent && selectedFee > 0) {
                paymentMethod = 'manual_upi';
                paymentStatus = 'pending_verification';
                status = 'pending_verification';
            }

            await addDoc(collection(db, 'enrollments'), {
                name,
                phone,
                email,
                city: enrollForm.city.trim(),
                currentSpeed: parseInt(enrollForm.currentSpeed) || 0,
                preferredLevel: enrollForm.preferredLevel,
                eventId: selectedEvent?.id || null,
                competition: eventTitle,
                amount: selectedFee,
                paymentMethod,
                paymentStatus: paymentId ? 'pending_verification' : paymentStatus,
                paymentId,
                orderId,
                status: 'Pending',
                createdAt: new Date().toISOString(),
            });

            if (selectedEvent) {
                const registerForEvent = httpsCallable(functions, 'registerForEvent');
                await registerForEvent({
                    eventId: selectedEvent.id,
                    studentId: phone,
                    name,
                    phone,
                    email,
                    paymentMethod,
                    paymentId,
                    orderId,
                    utrNumber: enrollForm.utrNumber.trim(),
                    screenshotUrl: useRazorpay ? '' : (enrollForm.screenshotUrl || ''),
                });
            }

            setReceiptData({ name, phone, email, eventTitle, amount: selectedFee, paymentId, orderId, method: paymentMethod, paymentStatus });
            setEnrollStep(4);
        } catch (err) {
            setEnrollError(err.message || 'Enrollment failed. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const inputStyle = {
        width: '100%',
        height: '42px',
        padding: '0 14px',
        borderRadius: '10px',
        background: 'var(--bg-input)',
        border: '1px solid var(--bg-glass-border)',
        color: 'var(--text-primary)',
        fontSize: '14px',
        outline: 'none',
        boxSizing: 'border-box',
    };

    const labelStyle = {
        display: 'block',
        fontSize: '12.5px',
        fontWeight: 600,
        color: 'var(--text-primary)',
        marginBottom: '6px',
    };

    const sectionCard = {
        background: 'var(--bg-secondary)',
        border: '1px solid var(--bg-glass-border)',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: 'var(--shadow-sm)',
    };

    return (
        <main style={{ minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
            <Seo />

            {/* ── 1. ASYMMETRIC SPLIT HERO ── */}
            <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 24px 48px' }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.95fr)',
                    gap: '44px',
                    alignItems: 'center',
                }} className="landing-hero-grid">
                    {/* Left Copy */}
                    <div>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px',
                            padding: '5px 12px', borderRadius: '999px', marginBottom: '20px',
                            background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                            fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)',
                        }}>
                            <span style={{
                                width: '7px', height: '7px', borderRadius: '50%',
                                background: isLiveNow ? '#dc2626' : 'var(--accent-success)',
                            }} />
                            {isLiveNow ? 'Competition live right now' : 'Live typing competition & institute platform'}
                        </div>

                        <h1 style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: 'clamp(34px, 5vw, 54px)',
                            fontWeight: 600,
                            lineHeight: 1.07,
                            letterSpacing: '-0.03em',
                            color: 'var(--text-primary)',
                            margin: '0 0 18px',
                        }}>
                            Run typing contests with real-time precision.
                        </h1>

                        <p style={{
                            fontSize: '16px',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.65,
                            maxWidth: '520px',
                            margin: '0 0 28px',
                        }}>
                            Enroll students, collect event fees through your own Razorpay account, host zero-lag live rounds, and publish verified leaderboards from one workspace.
                        </p>

                        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <button
                                type="button"
                                onClick={() => openEnroll(null)}
                                className="btn btn-primary btn-lg"
                                style={{ height: '46px', padding: '0 24px', fontSize: '14.5px' }}
                            >
                                <FiUserPlus size={16} /> Enroll Now
                            </button>
                            <Link to="/practice" className="btn btn-secondary btn-lg" style={{ height: '46px', padding: '0 22px', fontSize: '14.5px' }}>
                                <FiType size={15} /> Start Practice
                            </Link>
                            {adminMode && (
                                <Link to="/admin" className="btn btn-secondary btn-lg" style={{ height: '46px', padding: '0 22px', fontSize: '14.5px' }}>
                                    <FiActivity size={15} /> Admin Panel
                                </Link>
                            )}
                        </div>

                        {/* Inline trust row */}
                        <div style={{
                            display: 'flex', gap: '20px', flexWrap: 'wrap', marginTop: '28px',
                            fontSize: '12.5px', color: 'var(--text-muted)', fontWeight: 500,
                        }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><FiShield size={13} /> Anti-cheat tracking</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><FiLock size={13} /> Razorpay checkout</span>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><FiRadio size={13} /> Live rankings</span>
                        </div>
                    </div>

                    {/* Right Interactive Demo */}
                    <div>
                        <LiveMiniDemo />
                    </div>
                </div>
            </section>

            {/* ── 2. REAL LIVE METRICS STRIP ── */}
            <section style={{
                borderTop: '1px solid var(--bg-glass-border)',
                borderBottom: '1px solid var(--bg-glass-border)',
                background: 'var(--bg-secondary)',
            }}>
                <div style={{
                    maxWidth: '1200px', margin: '0 auto', padding: '26px 24px',
                    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '20px',
                }}>
                    {[
                        { label: 'Enrolled Students', value: counts.students > 0 ? counts.students.toLocaleString('en-IN') : '—', sub: 'Synced with Firestore' },
                        { label: 'Active Events', value: events.length, sub: 'Open for registration' },
                        { label: 'Published Winners', value: counts.winners, sub: 'Verified hall of fame' },
                        { label: 'Arena Status', value: isLiveNow ? 'LIVE' : 'Ready', sub: isLiveNow ? 'Match in progress' : 'Standing by' },
                    ].map((stat, i) => (
                        <div key={i} style={{ paddingLeft: i > 0 ? '4px' : 0 }}>
                            <div style={{
                                fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 600,
                                color: stat.value === 'LIVE' ? '#dc2626' : 'var(--text-primary)', lineHeight: 1.15,
                            }}>
                                {stat.value}
                            </div>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '3px' }}>{stat.label}</div>
                            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>{stat.sub}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── 3. LIVE ARENA & NEXT EVENT ── */}
            <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                    {/* Live Leaderboard Snapshot */}
                    <div style={sectionCard}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <div>
                                <div style={{ fontSize: '11.5px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-primary)' }}>
                                    Live Arena
                                </div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', fontWeight: 600, margin: '2px 0 0', color: 'var(--text-primary)' }}>
                                    Current Top Typists
                                </h2>
                            </div>
                            <Link to="/live" className="btn btn-secondary btn-sm">
                                Open <FiArrowRight size={13} />
                            </Link>
                        </div>

                        {liveTop.length === 0 ? (
                            <div style={{
                                padding: '28px 16px', textAlign: 'center', borderRadius: '12px',
                                background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)',
                                fontSize: '13.5px', color: 'var(--text-secondary)',
                            }}>
                                No active match right now. Rankings stream here automatically when students join the Playground.
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {liveTop.map((p, idx) => (
                                    <div key={p.id} style={{
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                        padding: '10px 14px', borderRadius: '10px',
                                        background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)',
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                            <span style={{
                                                width: '24px', height: '24px', borderRadius: '6px', flexShrink: 0,
                                                background: idx === 0 ? 'var(--accent-primary)' : 'var(--bg-secondary)',
                                                color: idx === 0 ? '#fff' : 'var(--text-secondary)',
                                                border: idx === 0 ? 'none' : '1px solid var(--bg-glass-border)',
                                                fontSize: '11.5px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                {idx + 1}
                                            </span>
                                            <span style={{ fontWeight: 500, fontSize: '13.5px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                {p.name || 'Student'}
                                            </span>
                                        </div>
                                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', fontWeight: 500, color: 'var(--accent-primary)', flexShrink: 0 }}>
                                            {p.wpm || 0} WPM · {p.accuracy || 0}%
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Next Event Card */}
                    <div style={{ ...sectionCard, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <div>
                                    <div style={{ fontSize: '11.5px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-primary)' }}>
                                        Next Event
                                    </div>
                                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', fontWeight: 600, margin: '2px 0 0', color: 'var(--text-primary)' }}>
                                        {nextEvent ? nextEvent.title : 'Upcoming Schedule'}
                                    </h2>
                                </div>
                                <Link to="/events" className="btn btn-secondary btn-sm">
                                    All Events <FiArrowRight size={13} />
                                </Link>
                            </div>

                            {nextEvent ? (
                                <>
                                    {nextEvent.description && (
                                        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55, margin: '0 0 16px' }}>
                                            {nextEvent.description}
                                        </p>
                                    )}
                                    <div style={{
                                        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px',
                                        padding: '14px', borderRadius: '12px',
                                        background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)',
                                        marginBottom: '18px',
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>DATE</div>
                                            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)', marginTop: '2px' }}>{nextEvent.eventDate || 'TBA'}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>PRIZE</div>
                                            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--accent-success)', marginTop: '2px' }}>
                                                {nextEvent.prize ? `₹${nextEvent.prize}` : 'Certificate'}
                                            </div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)' }}>FEE</div>
                                            <div style={{ fontSize: '13px', fontWeight: 500, color: 'var(--accent-primary)', marginTop: '2px' }}>
                                                {Number(nextEvent.entryFee) > 0 ? `₹${nextEvent.entryFee}` : 'Free'}
                                            </div>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <div style={{
                                    padding: '28px 16px', textAlign: 'center', borderRadius: '12px',
                                    background: 'var(--bg-primary)', border: '1px solid var(--bg-glass-border)',
                                    fontSize: '13.5px', color: 'var(--text-secondary)', marginBottom: '16px',
                                }}>
                                    No upcoming events published yet. Check back soon or enroll for a regular batch.
                                </div>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => openEnroll(nextEvent || null)}
                            className="btn btn-primary"
                            style={{ width: '100%', justifyContent: 'center', height: '42px' }}
                        >
                            <FiUserPlus size={15} /> {nextEvent ? `Register for Event${Number(nextEvent.entryFee) > 0 ? ` · ₹${nextEvent.entryFee}` : ' · Free'}` : 'Enroll for Coaching Batch'}
                        </button>
                    </div>
                </div>
            </section>

            {/* ── 4. HOW IT WORKS ── */}
            <section style={{
                background: 'var(--bg-secondary)',
                borderTop: '1px solid var(--bg-glass-border)',
                borderBottom: '1px solid var(--bg-glass-border)',
            }}>
                <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 24px' }}>
                    <div style={{ maxWidth: '520px', marginBottom: '32px' }}>
                        <div style={{ fontSize: '12px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '6px' }}>
                            Workflow
                        </div>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 600, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                            From signup to published results in three steps
                        </h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px' }}>
                        {[
                            { step: '01', title: 'Enroll & Pay', desc: 'Students fill details, choose an event, and pay directly via the admin’s Razorpay account or UPI.' },
                            { step: '02', title: 'Compete Live', desc: 'Zero-lag typing engine handles long paragraphs smoothly while tracking WPM, accuracy, and focus.' },
                            { step: '03', title: 'Publish Winners', desc: 'Review verified rankings, distribute prizes, and publish results to the public Hall of Fame.' },
                        ].map(item => (
                            <div key={item.step} style={{
                                padding: '22px',
                                borderRadius: '14px',
                                background: 'var(--bg-primary)',
                                border: '1px solid var(--bg-glass-border)',
                            }}>
                                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 600, color: 'var(--accent-primary)', marginBottom: '10px' }}>
                                    STEP {item.step}
                                </div>
                                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 500, margin: '0 0 8px', color: 'var(--text-primary)' }}>
                                    {item.title}
                                </h3>
                                <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
                                    {item.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── 5. PLATFORM CAPABILITIES ── */}
            <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '56px 24px' }}>
                <div style={{ maxWidth: '520px', marginBottom: '32px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '6px' }}>
                        Capabilities
                    </div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 600, margin: 0, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                        Built for serious typing institutes
                    </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                    {[
                        { icon: <FiZap size={18} />, title: 'Zero-Lag Typing Engine', desc: 'Run-length windowed DOM handles 10,000+ character passages with instant keystroke response.' },
                        { icon: <FiShield size={18} />, title: 'Anti-Cheat Controls', desc: 'Copy-paste blocking, tab-switch monitoring, and single-device session locking.' },
                        { icon: <FiCreditCard size={18} />, title: 'Direct Razorpay Checkout', desc: 'Connect your institute’s own Razorpay key and receive event fees directly with receipts.' },
                        { icon: <FiUsers size={18} />, title: 'Student & Batch Manager', desc: 'Create accounts, import CSV rosters, toggle status, and filter by batch or competition.' },
                        { icon: <FiTrendingUp size={18} />, title: 'Analytics & History', desc: 'Track speed progression, accuracy trends, and session history for every student.' },
                        { icon: <FiAward size={18} />, title: 'Verified Hall of Fame', desc: 'Publish official winners, payouts, and shareable leaderboard links with one click.' },
                    ].map((f, i) => (
                        <div key={i} style={{ ...sectionCard, padding: '20px' }}>
                            <div style={{
                                width: '36px', height: '36px', borderRadius: '9px',
                                background: 'var(--bg-input)', color: 'var(--accent-primary)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px',
                            }}>
                                {f.icon}
                            </div>
                            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15.5px', fontWeight: 500, margin: '0 0 6px', color: 'var(--text-primary)' }}>
                                {f.title}
                            </h3>
                            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
                                {f.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── 6. FINAL CTA ── */}
            <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px 64px' }}>
                <div style={{
                    ...sectionCard,
                    padding: '40px 32px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '20px',
                }}>
                    <div>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 600, margin: '0 0 6px', color: 'var(--text-primary)' }}>
                            Ready to join the next championship?
                        </h2>
                        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                            Enroll in under a minute or practice for free right now.
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => openEnroll(null)} className="btn btn-primary" style={{ height: '44px', padding: '0 22px' }}>
                            <FiUserPlus size={15} /> Enroll Now
                        </button>
                        <Link to="/winners" className="btn btn-secondary" style={{ height: '44px', padding: '0 20px' }}>
                            <FiAward size={15} /> View Winners
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer with Important Links */}
            <footer style={{
                borderTop: '1px solid var(--bg-glass-border)',
                background: 'var(--bg-secondary)',
                padding: '44px 24px 24px',
                color: 'var(--text-secondary)',
            }}>
                <div style={{
                    maxWidth: '1200px', margin: '0 auto',
                    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '32px', paddingBottom: '28px',
                    borderBottom: '1px solid var(--bg-glass-border)',
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 600 }}>
                            <span style={{
                                width: '28px', height: '28px', borderRadius: '7px',
                                background: 'var(--accent-primary)', color: '#fff',
                                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                                <FiZap size={14} />
                            </span>
                            Z Typers
                        </div>
                        <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--text-muted)', margin: 0 }}>
                            Live typing competition, practice, and institute management platform built for speed and accuracy.
                        </p>
                    </div>

                    <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '12px' }}>Platform</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
                            <Link to="/practice" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Practice</Link>
                            <Link to="/playground" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Playground</Link>
                            <Link to="/live" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Live Arena</Link>
                            <Link to="/leaderboard" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Rankings</Link>
                        </div>
                    </div>

                    <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '12px' }}>Events</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
                            <Link to="/events" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Upcoming Events</Link>
                            <Link to="/winners" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Hall of Fame</Link>
                            <Link to="/compare" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Compare Typists</Link>
                            <Link to="/enroll" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Enroll Now</Link>
                        </div>
                    </div>

                    <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '12px' }}>Account</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
                            <Link to="/student/dashboard" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Student Portal</Link>
                            <Link to="/about" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>About Developer</Link>
                        </div>
                    </div>
                </div>

                <div style={{
                    maxWidth: '1200px', margin: '0 auto', paddingTop: '18px',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    flexWrap: 'wrap', gap: '10px', fontSize: '12.5px', color: 'var(--text-muted)',
                }}>
                    <span>© 2026 Z Typers. All rights reserved.</span>
                    <span>
                        Built by <Link to="/about" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>Vinkal Prajapati</Link>
                    </span>
                </div>
            </footer>

            {/* ════════════════════ 3-STEP ENROLLMENT MODAL ════════════════════ */}
            {showEnrollModal && (
                <div
                    className="modal-overlay"
                    onClick={closeEnroll}
                    style={{ background: 'rgba(15, 23, 42, 0.62)', backdropFilter: 'blur(6px)', padding: '20px 16px' }}
                >
                    <div
                        className="modal"
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '560px',
                            width: '100%',
                            maxHeight: '90vh',
                            overflowY: 'auto',
                            background: 'var(--bg-secondary)',
                            color: 'var(--text-primary)',
                            border: '1px solid var(--bg-glass-border)',
                            borderRadius: '16px',
                            padding: 0,
                            boxShadow: 'var(--shadow-lg)',
                        }}
                    >
                        <div style={{
                            display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px',
                            padding: '20px 24px 16px', borderBottom: '1px solid var(--bg-glass-border)',
                        }}>
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '19px', margin: 0, color: 'var(--text-primary)' }}>
                                    Student Enrollment
                                </h2>
                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '3px 0 0' }}>
                                    {enrollStep === 1 && 'Step 1 of 3 — Enter your details'}
                                    {enrollStep === 2 && 'Step 2 of 3 — Choose an event'}
                                    {enrollStep === 3 && 'Step 3 of 3 — Payment & confirmation'}
                                    {enrollStep === 4 && 'Enrollment complete'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeEnroll}
                                aria-label="Close"
                                style={{
                                    width: '32px', height: '32px', borderRadius: '8px',
                                    border: '1px solid var(--bg-glass-border)', background: 'var(--bg-input)',
                                    color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    cursor: 'pointer', flexShrink: 0,
                                }}
                            >
                                <FiX size={16} />
                            </button>
                        </div>

                        {enrollStep < 4 && (
                            <div style={{
                                display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px',
                                padding: '14px 24px', borderBottom: '1px solid var(--bg-glass-border)',
                                background: 'var(--bg-primary)',
                            }}>
                                {[
                                    { n: 1, label: 'Details' },
                                    { n: 2, label: 'Select Event' },
                                    { n: 3, label: 'Payment' },
                                ].map(st => {
                                    const active = enrollStep === st.n;
                                    const done = enrollStep > st.n;
                                    return (
                                        <div key={st.n} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: active || done ? 700 : 500, color: active ? 'var(--accent-primary)' : done ? 'var(--accent-success)' : 'var(--text-muted)' }}>
                                            <span style={{
                                                width: '22px', height: '22px', borderRadius: '50%', flexShrink: 0,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 600,
                                                background: active ? 'var(--accent-primary)' : done ? 'var(--accent-success)' : 'var(--bg-input)',
                                                color: active || done ? '#fff' : 'var(--text-muted)',
                                                border: active || done ? 'none' : '1px solid var(--bg-glass-border)',
                                            }}>
                                                {done ? <FiCheck size={12} /> : st.n}
                                            </span>
                                            {st.label}
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        <div style={{ padding: '22px 24px 24px' }}>
                            {enrollError && (
                                <div style={{
                                    marginBottom: '16px', padding: '10px 14px', borderRadius: '10px',
                                    background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.28)',
                                    color: 'var(--accent-danger)', fontSize: '13px', fontWeight: 600,
                                }}>
                                    {enrollError}
                                </div>
                            )}

                            {enrollStep === 1 && (
                                <form onSubmit={handleStep1Next} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                    <div>
                                        <label style={labelStyle}>Full Name <span style={{ color: 'var(--accent-danger)' }}>*</span></label>
                                        <input type="text" required placeholder="e.g. Rahul Sharma" value={enrollForm.name} onChange={e => setEnrollForm(p => ({ ...p, name: e.target.value }))} style={inputStyle} />
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                                        <div>
                                            <label style={labelStyle}>Phone Number <span style={{ color: 'var(--accent-danger)' }}>*</span></label>
                                            <input type="tel" required placeholder="10-digit mobile number" value={enrollForm.phone} onChange={e => setEnrollForm(p => ({ ...p, phone: e.target.value }))} style={inputStyle} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Email Address</label>
                                            <input type="email" placeholder="yourname@gmail.com" value={enrollForm.email} onChange={e => setEnrollForm(p => ({ ...p, email: e.target.value }))} style={inputStyle} />
                                        </div>
                                    </div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                                        <div>
                                            <label style={labelStyle}>City / Institute</label>
                                            <input type="text" placeholder="e.g. Delhi / Apex Academy" value={enrollForm.city} onChange={e => setEnrollForm(p => ({ ...p, city: e.target.value }))} style={inputStyle} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Current Speed (WPM)</label>
                                            <input type="number" placeholder="e.g. 35" value={enrollForm.currentSpeed} onChange={e => setEnrollForm(p => ({ ...p, currentSpeed: e.target.value }))} style={inputStyle} />
                                        </div>
                                    </div>
                                    <div>
                                        <label style={labelStyle}>Level</label>
                                        <select value={enrollForm.preferredLevel} onChange={e => setEnrollForm(p => ({ ...p, preferredLevel: e.target.value }))} style={{ ...inputStyle, cursor: 'pointer' }}>
                                            <option value="beginner">Beginner (&lt; 30 WPM)</option>
                                            <option value="intermediate">Intermediate (30 - 60 WPM)</option>
                                            <option value="advanced">Advanced (60+ WPM)</option>
                                            <option value="competition">Championship Competitor</option>
                                        </select>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '14px', borderTop: '1px solid var(--bg-glass-border)', marginTop: '4px' }}>
                                        <button type="button" onClick={closeEnroll} className="btn btn-secondary">Cancel</button>
                                        <button type="submit" className="btn btn-primary">
                                            Choose Event <FiArrowRight size={15} />
                                        </button>
                                    </div>
                                </form>
                            )}

                            {enrollStep === 2 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 4px' }}>
                                        Select the event you want to enroll in, or choose general coaching admission.
                                    </p>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '320px', overflowY: 'auto', paddingRight: '4px' }}>
                                        {events.map(ev => {
                                            const active = selectedEvent?.id === ev.id;
                                            const fee = Number(ev.entryFee) || 0;
                                            return (
                                                <button
                                                    key={ev.id}
                                                    type="button"
                                                    onClick={() => setSelectedEvent(ev)}
                                                    style={{
                                                        width: '100%', textAlign: 'left', padding: '14px 16px',
                                                        borderRadius: '12px', cursor: 'pointer',
                                                        background: active ? 'var(--accent-gradient-light)' : 'var(--bg-input)',
                                                        border: `1.5px solid ${active ? 'var(--accent-primary)' : 'var(--bg-glass-border)'}`,
                                                        color: 'var(--text-primary)',
                                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px',
                                                    }}
                                                >
                                                    <div style={{ minWidth: 0 }}>
                                                        <div style={{ fontWeight: 500, fontSize: '14.5px', color: 'var(--text-primary)' }}>{ev.title}</div>
                                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><FiCalendar size={11} /> {ev.eventDate || 'TBA'}</span>
                                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><FiClock size={11} /> {Math.round((ev.duration || 600) / 60)} min</span>
                                                            {ev.prize ? <span>Prize: ₹{ev.prize}</span> : null}
                                                        </div>
                                                    </div>
                                                    <div style={{
                                                        fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '15px',
                                                        color: fee > 0 ? 'var(--accent-primary)' : 'var(--accent-success)', flexShrink: 0,
                                                    }}>
                                                        {fee > 0 ? `₹${fee}` : 'Free'}
                                                    </div>
                                                </button>
                                            );
                                        })}

                                        <button
                                            type="button"
                                            onClick={() => setSelectedEvent(null)}
                                            style={{
                                                width: '100%', textAlign: 'left', padding: '14px 16px',
                                                borderRadius: '12px', cursor: 'pointer',
                                                background: selectedEvent === null ? 'var(--accent-gradient-light)' : 'var(--bg-input)',
                                                border: `1.5px solid ${selectedEvent === null ? 'var(--accent-primary)' : 'var(--bg-glass-border)'}`,
                                                color: 'var(--text-primary)',
                                                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px',
                                            }}
                                        >
                                            <div>
                                                <div style={{ fontWeight: 500, fontSize: '14.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <FiLayers size={14} style={{ color: 'var(--accent-primary)' }} /> General Batch / Coaching Admission
                                                </div>
                                                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                                                    Join regular classes without selecting a specific event right now
                                                </div>
                                            </div>
                                            <span style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--accent-success)', flexShrink: 0 }}>Free</span>
                                        </button>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', paddingTop: '14px', borderTop: '1px solid var(--bg-glass-border)', marginTop: '4px' }}>
                                        <button type="button" onClick={() => setEnrollStep(1)} className="btn btn-secondary">
                                            <FiArrowLeft size={14} /> Back
                                        </button>
                                        <button type="button" onClick={() => setEnrollStep(3)} className="btn btn-primary">
                                            Continue to {selectedFee > 0 ? 'Payment' : 'Confirm'} <FiArrowRight size={15} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {enrollStep === 3 && (
                                <form onSubmit={handleFinalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div style={{
                                        padding: '14px 16px', borderRadius: '12px',
                                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                                        display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Student</span>
                                            <strong style={{ color: 'var(--text-primary)' }}>{enrollForm.name} ({enrollForm.phone})</strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span style={{ color: 'var(--text-secondary)' }}>Selected</span>
                                            <strong style={{ color: 'var(--text-primary)', textAlign: 'right' }}>{selectedEvent ? selectedEvent.title : 'General Batch'}</strong>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid var(--bg-glass-border)' }}>
                                            <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>Total Payable</span>
                                            <strong style={{ fontSize: '17px', fontFamily: 'var(--font-display)', color: selectedFee > 0 ? 'var(--accent-primary)' : 'var(--accent-success)' }}>
                                                {selectedFee > 0 ? `₹${selectedFee}` : 'Free'}
                                            </strong>
                                        </div>
                                    </div>

                                    {selectedEvent && selectedFee > 0 ? (
                                        useRazorpay ? (
                                            <div style={{
                                                padding: '14px 16px', borderRadius: '12px',
                                                border: '1px solid var(--bg-glass-border)', background: 'var(--bg-primary)',
                                                fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '10px',
                                            }}>
                                                <FiShield size={18} style={{ color: 'var(--accent-success)', flexShrink: 0 }} />
                                                <span>Secure checkout powered by admin&apos;s Razorpay account ({paymentConfig?.paymentMode === 'live' ? 'Live' : 'Test'} mode). Supports UPI, Cards &amp; NetBanking.</span>
                                            </div>
                                        ) : (
                                            <div style={{
                                                padding: '16px', borderRadius: '12px',
                                                border: '1px solid var(--bg-glass-border)', background: 'var(--bg-primary)',
                                                display: 'flex', flexDirection: 'column', gap: '12px',
                                            }}>
                                                <div style={{ fontWeight: 500, fontSize: '13.5px', color: 'var(--text-primary)' }}>Manual UPI Payment</div>
                                                <div style={{
                                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px',
                                                    padding: '10px 12px', borderRadius: '8px', background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                                                }}>
                                                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 500 }}>
                                                        {selectedEvent.upiId || 'Not configured'}
                                                    </span>
                                                    {selectedEvent.upiId && (
                                                        <button type="button" onClick={() => handleCopyUpi(selectedEvent.upiId)} className="btn btn-secondary btn-sm">
                                                            {copiedUpi ? <><FiCheck size={12} /> Copied</> : <><FiCopy size={12} /> Copy</>}
                                                        </button>
                                                    )}
                                                </div>
                                                {selectedEvent.qrCodeUrl && (
                                                    <div style={{ textAlign: 'center' }}>
                                                        <img src={selectedEvent.qrCodeUrl} alt="UPI QR" style={{ maxWidth: '140px', borderRadius: '8px', background: '#fff', padding: '6px', border: '1px solid var(--bg-glass-border)' }} />
                                                    </div>
                                                )}
                                                <div>
                                                    <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '6px' }}><FiImage size={13} /> Payment Screenshot *</label>
                                                    <input type="file" accept="image/*" onChange={handleScreenshotUpload} style={{ fontSize: '13px', color: 'var(--text-secondary)' }} />
                                                </div>
                                                <div>
                                                    <label style={labelStyle}>UTR / Ref Number (optional)</label>
                                                    <input type="text" placeholder="12-digit UTR number" value={enrollForm.utrNumber} onChange={e => setEnrollForm(p => ({ ...p, utrNumber: e.target.value }))} style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }} />
                                                </div>
                                            </div>
                                        )
                                    ) : (
                                        <div style={{
                                            padding: '12px 14px', borderRadius: '10px',
                                            background: 'rgba(5,150,105,0.08)', border: '1px solid rgba(5,150,105,0.24)',
                                            color: 'var(--accent-success)', fontSize: '13px', fontWeight: 600,
                                            display: 'flex', alignItems: 'center', gap: '8px',
                                        }}>
                                            <FiCheckCircle size={15} /> No payment required. Click below to finish enrollment.
                                        </div>
                                    )}

                                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', paddingTop: '14px', borderTop: '1px solid var(--bg-glass-border)' }}>
                                        <button type="button" onClick={() => setEnrollStep(2)} className="btn btn-secondary" disabled={submitting || processing}>
                                            <FiArrowLeft size={14} /> Back
                                        </button>
                                        <button type="submit" className="btn btn-primary" disabled={submitting || processing}>
                                            {submitting || processing
                                                ? 'Processing...'
                                                : selectedEvent && selectedFee > 0 && useRazorpay
                                                    ? <><FiCreditCard size={15} /> Pay ₹{selectedFee} &amp; Enroll</>
                                                    : <><FiCheck size={15} /> Complete Enrollment</>}
                                        </button>
                                    </div>
                                </form>
                            )}

                            {enrollStep === 4 && receiptData && (
                                <div style={{ textAlign: 'center', padding: '12px 4px 4px' }}>
                                    <div style={{
                                        width: '54px', height: '54px', borderRadius: '50%', margin: '0 auto 14px',
                                        background: 'rgba(5,150,105,0.12)', color: 'var(--accent-success)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <FiCheckCircle size={26} />
                                    </div>
                                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 8px' }}>
                                        Enrollment Successful
                                    </h3>
                                    <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', lineHeight: 1.6, margin: '0 auto 18px', maxWidth: '380px' }}>
                                        Thank you, <strong style={{ color: 'var(--text-primary)' }}>{receiptData.name}</strong>. You are enrolled for{' '}
                                        <strong style={{ color: 'var(--text-primary)' }}>{receiptData.eventTitle}</strong>.
                                        {receiptData.paymentId && (
                                            <span style={{ display: 'block', marginTop: '6px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-muted)' }}>
                                                Payment ID: {receiptData.paymentId}
                                            </span>
                                        )}
                                    </p>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        <button type="button" onClick={() => downloadEnrollmentReceipt(receiptData)} className="btn btn-primary" style={{ justifyContent: 'center' }}>
                                            <FiDownload size={14} /> Download Receipt
                                        </button>
                                        <button type="button" onClick={closeEnroll} className="btn btn-secondary" style={{ justifyContent: 'center' }}>
                                            Done
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @media (max-width: 920px) {
                    .landing-hero-grid {
                        grid-template-columns: 1fr !important;
                        gap: 28px !important;
                    }
                }
            `}</style>
        </main>
    );
}
