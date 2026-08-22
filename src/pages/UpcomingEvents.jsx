import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Link, useSearchParams } from 'react-router-dom';
import { useStudentAuth } from '../context/StudentAuthContext';
import { EVENT_STATES, ENROLLMENT_STATES, validateEnrollmentEligibility } from '../lib/eventLifecycle';
import {
    FiCalendar, FiClock, FiDollarSign, FiUsers, FiZap, FiAward, FiCheckCircle,
    FiSearch, FiFilter, FiCreditCard, FiDownload, FiPlay, FiAlertCircle, FiX,
    FiCopy, FiCheck, FiUpload, FiSmartphone, FiImage, FiUserPlus
} from 'react-icons/fi';

const downloadReceipt = ({ eventTitle, amount, paymentId, name, email, phone }) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        alert('Please allow popups to download the receipt');
        return;
    }
    const receiptHtml = `
        <html>
        <head>
            <title>Payment Receipt - Z Typers</title>
            <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; background-color: #fff; }
                .receipt-container { max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; padding: 30px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                .header { text-align: center; border-bottom: 2px solid #7c3aed; padding-bottom: 20px; margin-bottom: 30px; }
                .logo { font-size: 28px; font-weight: 800; color: #7c3aed; margin-bottom: 5px; }
                .title { font-size: 16px; color: #666; text-transform: uppercase; letter-spacing: 1px; }
                .row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; }
                .label { color: #666; }
                .value { font-weight: 600; color: #111; }
                .total-row { border-top: 2px dashed #e0e0e0; padding-top: 15px; margin-top: 15px; }
                .total-value { font-size: 20px; font-weight: 800; color: #10b981; }
            </style>
        </head>
        <body>
            <div class="receipt-container">
                <div class="header">
                    <div class="logo">⚡ Z TYPERS</div>
                    <div class="title">Official Tournament Enrollment Receipt</div>
                </div>
                <div class="row"><span class="label">Event:</span><span class="value">${eventTitle}</span></div>
                <div class="row"><span class="label">Participant Name:</span><span class="value">${name}</span></div>
                <div class="row"><span class="label">Payment Reference:</span><span class="value">${paymentId}</span></div>
                <div class="row total-row"><span class="label">Amount Paid:</span><span class="total-value">₹${amount}</span></div>
            </div>
        </body>
        </html>
    `;
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
    printWindow.print();
};

function getCountdown(dateStr, timeStr) {
    if (!dateStr) return null;
    const target = new Date(`${dateStr}T${timeStr || '00:00'}`);
    const now = new Date();
    const diff = target - now;
    if (diff <= 0) return { label: 'Started', expired: true, days: 0, hours: 0, mins: 0, secs: 0 };
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    return { expired: false, days, hours, mins, secs };
}

export default function UpcomingEvents() {
    const { student } = useStudentAuth();
    const [searchParams] = useSearchParams();
    const registerParam = searchParams.get('register');
    const [events, setEvents] = useState([]);
    const [existingEnrollments, setExistingEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);
    const [enrolledIds, setEnrolledIds] = useState(new Set());

    // Registration Modal
    const [enrollTarget, setEnrollTarget] = useState(null);
    const [enrollForm, setEnrollForm] = useState({
        name: '',
        phone: '',
        email: '',
        studentId: '',
        utrNumber: '',
        screenshotUrl: '',
    });

    const [copiedUpi, setCopiedUpi] = useState(false);
    const [enrollMsg, setEnrollMsg] = useState('');
    const [filterDifficulty, setFilterDifficulty] = useState('All');
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [countdowns, setCountdowns] = useState({});
    const [registrationDone, setRegistrationDone] = useState(null);

    // 1. Subscribe to ONLY published admin-created events from Firestore
    useEffect(() => {
        const q = query(collection(db, 'events'), where('published', '==', true));
        const unsub = onSnapshot(q, (snap) => {
            const evts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            evts.sort((a, b) => (a.eventDate || '').localeCompare(b.eventDate || ''));
            setEvents(evts);
            setLoading(false);
        }, (err) => {
            console.error('Events load error:', err);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    // Auto-open modal if URL search query contains ?register=
    useEffect(() => {
        if (!registerParam || events.length === 0 || enrollTarget) return;
        let target = events.find(e => e.id === registerParam);
        if (!target && (registerParam === 'true' || registerParam === 'open')) {
            target = events.find(e => e.status !== 'completed' && e.status !== 'cancelled') || events[0];
        }
        if (target) {
            openEnrollModal(target);
        }
    }, [registerParam, events]);

    // 2. Subscribe to student's enrollments
    useEffect(() => {
        const studentId = student?.id || student?.studentId;
        if (!studentId) return;

        const q = query(collection(db, 'event_enrollments'), where('studentId', '==', studentId));
        const unsub = onSnapshot(q, snap => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            setExistingEnrollments(list);
            const enrolledSet = new Set(list.map(e => e.eventId));
            setEnrolledIds(enrolledSet);
        });
        return () => unsub();
    }, [student?.id, student?.studentId]);

    // 3. Live countdown timer
    useEffect(() => {
        const updateCountdowns = () => {
            const cd = {};
            events.forEach(ev => {
                cd[ev.id] = getCountdown(ev.eventDate, ev.eventTime);
            });
            setCountdowns(cd);
        };
        updateCountdowns();
        const interval = setInterval(updateCountdowns, 1000);
        return () => clearInterval(interval);
    }, [events]);

    const openEnrollModal = (event) => {
        setEnrollTarget(event);
        setEnrollForm({
            name: student?.name || '',
            phone: student?.phone || '',
            email: student?.email || '',
            studentId: student?.studentId || student?.id || '',
            utrNumber: '',
            screenshotUrl: '',
        });
        setEnrollMsg('');
    };

    const handleScreenshotUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            setEnrollForm(prev => ({ ...prev, screenshotUrl: evt.target.result }));
        };
        reader.readAsDataURL(file);
    };

    const handleCopyUpi = (upiId) => {
        if (!upiId) return;
        navigator.clipboard.writeText(upiId);
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2000);
    };

    // Submit Manual UPI Registration
    const handleSubmitRegistration = async (e) => {
        e.preventDefault();
        if (!enrollTarget) return;

        const isPaid = Number(enrollTarget.entryFee) > 0;
        if (isPaid && !enrollForm.screenshotUrl) {
            alert('Please upload your UPI payment screenshot to complete registration.');
            return;
        }

        const studentProfile = student || {
            id: enrollForm.studentId || enrollForm.phone || `GUEST_${Date.now()}`,
            name: enrollForm.name.trim(),
        };

        // Enforce centralized eligibility checks
        const eligibility = validateEnrollmentEligibility({
            event: enrollTarget,
            student: studentProfile,
            existingEnrollments,
        });

        if (!eligibility.eligible) {
            setEnrollMsg(`❌ ${eligibility.reason}`);
            return;
        }

        setEnrolling(true);
        setEnrollMsg('');

        try {
            const enrollmentData = {
                eventId: enrollTarget.id,
                eventTitle: enrollTarget.title,
                studentId: studentProfile.id,
                name: enrollForm.name.trim(),
                phone: enrollForm.phone.trim(),
                email: enrollForm.email.trim(),
                amount: isPaid ? Number(enrollTarget.entryFee) : 0,
                entryFee: isPaid ? Number(enrollTarget.entryFee) : 0,
                paymentMethod: isPaid ? 'manual_upi' : 'free',
                paymentStatus: isPaid ? 'pending_verification' : 'paid',
                status: isPaid ? 'pending_verification' : 'confirmed',
                utrNumber: enrollForm.utrNumber.trim() || null,
                screenshotUrl: enrollForm.screenshotUrl || null,
                instituteId: enrollTarget.instituteId || null,
                createdAt: new Date().toISOString(),
                enrolledAt: new Date().toISOString(),
            };

            await addDoc(collection(db, 'event_enrollments'), enrollmentData);

            // Increment participant counter
            await updateDoc(doc(db, 'events', enrollTarget.id), {
                currentParticipants: (Number(enrollTarget.currentParticipants) || 0) + 1,
            });

            setEnrolledIds(prev => new Set([...prev, enrollTarget.id]));
            setRegistrationDone({
                event: enrollTarget,
                data: enrollmentData,
            });
            setEnrollTarget(null);
        } catch (err) {
            console.error('Enrollment error:', err);
            setEnrollMsg('Error: ' + err.message);
        } finally {
            setEnrolling(false);
        }
    };

    const filteredEvents = events.filter(ev => {
        if (filterDifficulty !== 'All' && ev.difficulty !== filterDifficulty) return false;
        if (filterStatus !== 'all' && (ev.status || EVENT_STATES.PUBLISHED) !== filterStatus) return false;
        if (searchQuery && !ev.title?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        return true;
    });

    const CountdownBox = ({ value, label }) => (
        <div style={{ textAlign: 'center' }}>
            <div style={{
                background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(6px)',
                borderRadius: '8px', padding: '6px 10px', minWidth: '40px',
                fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 800,
                color: '#fff', border: '1px solid rgba(255,255,255,0.2)',
            }}>{String(value).padStart(2, '0')}</div>
            <div style={{ fontSize: '9px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginTop: '2px', textTransform: 'uppercase' }}>{label}</div>
        </div>
    );

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1200px' }}>
            <div style={{ textAlign: 'center', marginBottom: '36px' }}>
                <span style={{ fontSize: '50px' }}>🏆</span>
                <h1 className="page-title" style={{ fontSize: '32px', marginBottom: '8px' }}>Championship Events</h1>
                <p className="page-subtitle" style={{ fontSize: '15px' }}>
                    Compete in live typing tournaments, win cash prizes, and earn verified certificates
                </p>
            </div>

            {/* Filter Bar */}
            <div className="glass-card" style={{ marginBottom: '28px', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: '240px' }}>
                    <FiSearch style={{ color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        className="input"
                        placeholder="Search tournament by name..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{ border: 'none', background: 'transparent' }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <select
                        className="input"
                        style={{ padding: '6px 12px', fontSize: '13px', minWidth: '130px' }}
                        value={filterDifficulty}
                        onChange={e => setFilterDifficulty(e.target.value)}
                    >
                        <option value="All">All Levels</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>

                    <select
                        className="input"
                        style={{ padding: '6px 12px', fontSize: '13px', minWidth: '150px' }}
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                    >
                        <option value="all">All Status</option>
                        <option value={EVENT_STATES.REGISTRATION_OPEN}>Registration Open</option>
                        <option value={EVENT_STATES.LIVE}>🔴 Live Now</option>
                        <option value={EVENT_STATES.COMPLETED}>Completed</option>
                    </select>
                </div>
            </div>

            {/* Events Grid */}
            {loading ? (
                <div className="glass-card" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading official tournament championships...
                </div>
            ) : filteredEvents.length === 0 ? (
                <div className="glass-card" style={{ textAlign: 'center', padding: '64px 20px' }}>
                    <div style={{ fontSize: '56px', marginBottom: '16px' }}>🏁</div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '22px', marginBottom: '8px' }}>
                        No Upcoming Tournaments Right Now
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '440px', margin: '0 auto 24px' }}>
                        Admin has not published any live events at this moment. Please check back soon or practice in the playground.
                    </p>
                    <Link to="/practice" className="btn btn-primary">
                        <FiPlay /> Practice Typing
                    </Link>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
                    {filteredEvents.map(ev => {
                        const isEnrolled = enrolledIds.has(ev.id);
                        const isLive = ev.status === EVENT_STATES.LIVE;
                        const isRegOpen = ev.status === EVENT_STATES.REGISTRATION_OPEN || ev.status === EVENT_STATES.PUBLISHED;
                        const isCompleted = ev.status === EVENT_STATES.COMPLETED;
                        const cd = countdowns[ev.id];
                        const fee = Number(ev.entryFee) || 0;

                        return (
                            <div key={ev.id} className="glass-card" style={{
                                display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                                padding: '24px', position: 'relative', overflow: 'hidden',
                                border: isLive ? '1px solid rgba(239,68,68,0.4)' : undefined,
                            }}>
                                {isLive && (
                                    <div style={{
                                        position: 'absolute', top: 0, right: 0, background: '#ef4444', color: '#fff',
                                        fontSize: '10px', fontWeight: 900, padding: '4px 12px', borderBottomLeftRadius: '10px',
                                        letterSpacing: '1px',
                                    }}>
                                        🔴 LIVE MATCH
                                    </div>
                                )}

                                <div>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '12px' }}>
                                        <span style={{
                                            padding: '3px 10px', borderRadius: 'var(--radius-full)', fontSize: '11px', fontWeight: 800,
                                            background: ev.difficulty === 'Hard' ? 'rgba(239,68,68,0.15)' : ev.difficulty === 'Medium' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
                                            color: ev.difficulty === 'Hard' ? '#ef4444' : ev.difficulty === 'Medium' ? '#f59e0b' : '#10b981',
                                        }}>
                                            {ev.difficulty || 'Medium'} Level
                                        </span>
                                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                                            ⏱️ {Math.round((ev.duration || 60) / 60)} min
                                        </span>
                                    </div>

                                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px', marginBottom: '8px' }}>
                                        {ev.title}
                                    </h3>

                                    {ev.description && (
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
                                            {ev.description}
                                        </p>
                                    )}

                                    {/* Stats Highlights */}
                                    <div style={{
                                        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', padding: '14px',
                                        background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', marginBottom: '18px'
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>💰 Prize Pool</div>
                                            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-success)', fontFamily: 'var(--font-display)' }}>
                                                {ev.prize ? `₹${ev.prize}` : 'Medal / Cert'}
                                            </div>
                                        </div>

                                        <div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>🎟️ Entry Fee</div>
                                            <div style={{ fontSize: '18px', fontWeight: 800, color: fee > 0 ? 'var(--accent-warning)' : 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                                                {fee > 0 ? `₹${fee}` : 'FREE'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Countdown Box if scheduled */}
                                    {cd && !cd.expired && (
                                        <div style={{
                                            padding: '12px', background: 'rgba(124,58,237,0.12)', borderRadius: 'var(--radius-md)',
                                            display: 'flex', justifyContent: 'space-around', alignItems: 'center', marginBottom: '18px'
                                        }}>
                                            <CountdownBox value={cd.days} label="Days" />
                                            <CountdownBox value={cd.hours} label="Hours" />
                                            <CountdownBox value={cd.mins} label="Mins" />
                                            <CountdownBox value={cd.secs} label="Secs" />
                                        </div>
                                    )}
                                </div>

                                <div style={{ borderTop: '1px solid var(--bg-glass-border)', paddingTop: '16px' }}>
                                    {isEnrolled ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                            <div style={{
                                                padding: '10px', textAlign: 'center', background: 'rgba(16,185,129,0.15)',
                                                color: '#10b981', fontWeight: 800, fontSize: '13px', borderRadius: 'var(--radius-md)'
                                            }}>
                                                ✓ Registered & Ready
                                            </div>
                                            {isLive && (
                                                <Link to="/playground" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', background: '#ef4444', borderColor: '#ef4444' }}>
                                                    <FiPlay /> Enter Live Match Arena (Login Required)
                                                </Link>
                                            )}
                                        </div>
                                    ) : isCompleted ? (
                                        <Link to="/winners" className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                                            <FiAward /> View Final Winners
                                        </Link>
                                    ) : (
                                        <button
                                            onClick={() => openEnrollModal(ev)}
                                            className="btn btn-primary"
                                            style={{ width: '100%', justifyContent: 'center', background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none' }}
                                        >
                                            <FiUserPlus /> {isLive ? 'Join Live Championship' : 'Enroll Now / Register'} ({fee > 0 ? `₹${fee}` : 'Free'})
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* ════════════════════ MANUAL UPI REGISTRATION MODAL ════════════════════ */}
            {enrollTarget && (
                <div className="modal-overlay" onClick={() => setEnrollTarget(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{
                        maxWidth: '560px', width: '100%', maxHeight: '90vh', overflowY: 'auto',
                        background: 'var(--bg-glass)', backdropFilter: 'blur(24px)',
                        border: '1px solid var(--bg-glass-border)', borderRadius: '20px',
                        padding: '28px', boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px', margin: 0 }}>
                                    📝 Tournament Registration
                                </h2>
                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                                    {enrollTarget.title}
                                </p>
                            </div>
                            <button onClick={() => setEnrollTarget(null)} className="btn-icon"><FiX size={18} /></button>
                        </div>

                        {enrollMsg && (
                            <div style={{
                                padding: '10px 14px', background: 'rgba(239,68,68,0.15)', color: '#ef4444',
                                borderRadius: 'var(--radius-md)', marginBottom: '16px', fontSize: '13px', fontWeight: 700
                            }}>
                                {enrollMsg}
                            </div>
                        )}

                        <form onSubmit={handleSubmitRegistration}>
                            <div className="form-group">
                                <label className="input-label">Participant Full Name *</label>
                                <input
                                    type="text"
                                    className="input"
                                    placeholder="Enter your full name"
                                    value={enrollForm.name}
                                    onChange={e => setEnrollForm(prev => ({ ...prev, name: e.target.value }))}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">WhatsApp / Mobile Number *</label>
                                    <input
                                        type="tel"
                                        className="input"
                                        placeholder="e.g. 9876543210"
                                        value={enrollForm.phone}
                                        onChange={e => setEnrollForm(prev => ({ ...prev, phone: e.target.value }))}
                                        required
                                    />
                                </div>

                                <div className="form-group" style={{ flex: 1 }}>
                                    <label className="input-label">Email Address (Optional)</label>
                                    <input
                                        type="email"
                                        className="input"
                                        placeholder="yourname@gmail.com"
                                        value={enrollForm.email}
                                        onChange={e => setEnrollForm(prev => ({ ...prev, email: e.target.value }))}
                                    />
                                </div>
                            </div>

                            {/* Manual UPI Payment Box if Paid Event */}
                            {Number(enrollTarget.entryFee) > 0 ? (
                                <div style={{
                                    padding: '18px', background: 'rgba(124,58,237,0.08)',
                                    border: '1px solid rgba(124,58,237,0.25)', borderRadius: 'var(--radius-lg)',
                                    marginBottom: '20px'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                        <span style={{ fontWeight: 800, fontSize: '14px', color: 'var(--accent-primary)' }}>
                                            💳 Manual UPI Payment
                                        </span>
                                        <span style={{ fontWeight: 900, fontSize: '18px', color: 'var(--accent-success)' }}>
                                            Fee: ₹{enrollTarget.entryFee}
                                        </span>
                                    </div>

                                    {/* Admin UPI Details */}
                                    <div style={{ marginBottom: '14px', background: 'var(--bg-input)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px' }}>Pay directly to UPI ID:</div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '15px', color: 'var(--text-primary)' }}>
                                                {enrollTarget.upiId || 'academy@upi'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleCopyUpi(enrollTarget.upiId || 'academy@upi')}
                                                className="btn btn-secondary btn-sm"
                                                style={{ padding: '4px 10px', fontSize: '11px' }}
                                            >
                                                {copiedUpi ? <><FiCheck /> Copied</> : <><FiCopy /> Copy UPI</>}
                                            </button>
                                        </div>
                                        {enrollTarget.payeeName && (
                                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                                                Name: <strong>{enrollTarget.payeeName}</strong>
                                            </div>
                                        )}
                                    </div>

                                    {/* Admin QR Code if present */}
                                    {enrollTarget.qrCodeUrl && (
                                        <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                                            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>Scan QR Code with any UPI App (GPay / PhonePe / Paytm):</div>
                                            <img
                                                src={enrollTarget.qrCodeUrl}
                                                alt="UPI QR Code"
                                                style={{ maxWidth: '180px', maxHeight: '180px', borderRadius: '8px', border: '2px solid var(--accent-primary)', background: '#fff', padding: '6px' }}
                                            />
                                        </div>
                                    )}

                                    {/* Screenshot Upload Requirement */}
                                    <div className="form-group" style={{ marginBottom: '12px' }}>
                                        <label className="input-label" style={{ color: 'var(--accent-warning)', fontWeight: 800 }}>
                                            📸 Upload Payment Screenshot (Mandatory) *
                                        </label>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={handleScreenshotUpload}
                                            required
                                            style={{ fontSize: '13px' }}
                                        />
                                        {enrollForm.screenshotUrl && (
                                            <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <img src={enrollForm.screenshotUrl} alt="Preview" style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover' }} />
                                                <span style={{ fontSize: '12px', color: 'var(--accent-success)', fontWeight: 700 }}>✓ Screenshot attached</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* UTR Reference Input */}
                                    <div className="form-group" style={{ marginBottom: '12px' }}>
                                        <label className="input-label">UTR / UPI Ref Number (12 Digits)</label>
                                        <input
                                            type="text"
                                            className="input"
                                            placeholder="e.g. 328491823902"
                                            value={enrollForm.utrNumber}
                                            onChange={e => setEnrollForm(prev => ({ ...prev, utrNumber: e.target.value }))}
                                            style={{ fontFamily: 'var(--font-mono)' }}
                                        />
                                    </div>

                                    {/* WhatsApp Notice */}
                                    {enrollTarget.whatsappPhone && (
                                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'rgba(16,185,129,0.1)', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>
                                            📱 Payment screenshot is number par WhatsApp karein: <strong>{enrollTarget.whatsappPhone}</strong>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div style={{ padding: '14px', background: 'rgba(16,185,129,0.1)', borderRadius: 'var(--radius-md)', marginBottom: '18px', color: '#10b981', fontWeight: 700, fontSize: '13px' }}>
                                    ✓ Free Event — Instant official confirmation upon registration.
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
                                <button type="button" onClick={() => setEnrollTarget(null)} className="btn btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" disabled={enrolling} className="btn btn-primary" style={{ minWidth: '160px' }}>
                                    {enrolling ? 'Submitting...' : <><FiCheck /> Submit Registration</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ════════════════════ REGISTRATION SUCCESS MODAL ════════════════════ */}
            {registrationDone && (
                <div className="modal-overlay" onClick={() => setRegistrationDone(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{
                        maxWidth: '480px', width: '100%', textAlign: 'center',
                        background: 'var(--bg-glass)', backdropFilter: 'blur(24px)',
                        border: '1px solid var(--accent-success)', borderRadius: '20px',
                        padding: '32px',
                    }}>
                        <div style={{ fontSize: '56px', marginBottom: '12px' }}>🎉</div>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '22px', marginBottom: '8px' }}>
                            Registration Submitted!
                        </h2>
                        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
                            {registrationDone.data.amount > 0 ? (
                                <>
                                    Your registration for <strong>{registrationDone.event.title}</strong> has been received!
                                    <br />
                                    <span style={{ color: 'var(--accent-primary)', fontWeight: 700, display: 'inline-block', marginTop: '6px' }}>
                                        Admin will verify your payment and provide your Official Student ID & Password to log in and participate.
                                    </span>
                                </>
                            ) : (
                                <>
                                    You are officially registered for <strong>{registrationDone.event.title}</strong>! Use your assigned Student ID & Password to log in.
                                </>
                            )}
                        </p>

                        {/* WhatsApp Action Button if phone is configured */}
                        {registrationDone.event.whatsappPhone && (
                            <a
                                href={`https://wa.me/${registrationDone.event.whatsappPhone.replace(/[^0-9]/g, '')}?text=Hello,%20I%20have%20submitted%20registration%20for%20event%20${encodeURIComponent(registrationDone.event.title)}.%20Name:%20${encodeURIComponent(registrationDone.data.name)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="btn btn-primary"
                                style={{ width: '100%', justifyContent: 'center', background: '#25D366', borderColor: '#25D366', color: '#fff', marginBottom: '10px' }}
                            >
                                <FiSmartphone /> WhatsApp Admin Payment Proof
                            </a>
                        )}

                        <button onClick={() => setRegistrationDone(null)} className="btn btn-secondary" style={{ width: '100%' }}>
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
