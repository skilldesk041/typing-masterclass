import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { collection, query, where, onSnapshot, addDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, db, functions } from '../lib/firebase';
import { Link, useSearchParams } from 'react-router-dom';
import { useStudentAuth } from '../context/StudentAuthContext';
import usePayment from '../hooks/usePayment';
import { EVENT_STATES, validateEnrollmentEligibility } from '../lib/eventLifecycle';
import Seo from '../components/Seo';
import {
    FiCalendar, FiClock, FiUsers, FiAward, FiCheckCircle,
    FiSearch, FiCreditCard, FiDownload, FiPlay, FiX,
    FiCopy, FiCheck, FiSmartphone, FiImage, FiUserPlus, FiShield
} from 'react-icons/fi';

const downloadReceipt = ({ eventTitle, amount, paymentId, orderId, name, email, phone, method }) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
        alert('Please allow popups to download the receipt');
        return;
    }
    const date = new Date().toLocaleString('en-IN');
    const isPaid = Number(amount) > 0;
    const receiptHtml = `
        <html>
        <head>
            <title>Receipt - ${eventTitle} | Z Typers</title>
            <style>
                body { font-family: Inter, -apple-system, sans-serif; padding: 40px 20px; color: #111827; background: #f9fafb; }
                .box { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #e5e7eb; padding: 32px; border-radius: 12px; }
                .head { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #e5e7eb; padding-bottom: 18px; margin-bottom: 22px; }
                .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
                .tag { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #059669; background: #ecfdf5; border: 1px solid #a7f3d0; padding: 4px 10px; border-radius: 999px; }
                .row { display: flex; justify-content: space-between; padding: 9px 0; font-size: 14px; border-bottom: 1px solid #f3f4f6; }
                .label { color: #6b7280; }
                .val { font-weight: 600; color: #111827; text-align: right; }
                .mono { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12.5px; }
                .total { display: flex; justify-content: space-between; padding-top: 16px; margin-top: 12px; font-size: 16px; font-weight: 800; }
                .foot { text-align: center; margin-top: 28px; font-size: 12px; color: #9ca3af; }
            </style>
        </head>
        <body>
            <div class="box">
                <div class="head">
                    <div>
                        <div class="brand">Z Typers</div>
                        <div style="font-size:12px;color:#6b7280;margin-top:3px;">Official Tournament Enrollment Receipt</div>
                    </div>
                    <span class="tag">${isPaid ? (method === 'razorpay' ? 'PAID' : 'SUBMITTED') : 'CONFIRMED'}</span>
                </div>
                <div class="row"><span class="label">Event</span><span class="val">${eventTitle}</span></div>
                <div class="row"><span class="label">Participant</span><span class="val">${name}</span></div>
                ${phone ? `<div class="row"><span class="label">Phone</span><span class="val">${phone}</span></div>` : ''}
                ${email ? `<div class="row"><span class="label">Email</span><span class="val">${email}</span></div>` : ''}
                <div class="row"><span class="label">Date</span><span class="val">${date}</span></div>
                ${paymentId ? `<div class="row"><span class="label">Payment ID</span><span class="val mono">${paymentId}</span></div>` : ''}
                ${orderId ? `<div class="row"><span class="label">Order ID</span><span class="val mono">${orderId}</span></div>` : ''}
                <div class="row"><span class="label">Method</span><span class="val">${method === 'razorpay' ? 'Razorpay Online' : method === 'manual_upi' ? 'Manual UPI' : 'Free Entry'}</span></div>
                <div class="total"><span>Total Amount</span><span>${isPaid ? `₹${amount}` : 'FREE'}</span></div>
                <div class="foot">Computer-generated receipt • © ${new Date().getFullYear()} Z Typers</div>
            </div>
            <script>window.onload = function() { window.print(); };</script>
        </body>
        </html>
    `;
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
};

function getCountdown(dateStr, timeStr) {
    if (!dateStr) return null;
    const timeMatch = String(timeStr || '00:00').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
    if (!timeMatch) return null;
    let hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    if (minutes > 59 || hours > 23 || (!timeMatch[3] && hours > 23)) return null;
    if (timeMatch[3]) {
        if (hours < 1 || hours > 12) return null;
        hours = (hours % 12) + (timeMatch[3].toUpperCase() === 'PM' ? 12 : 0);
    }
    const normalizedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    const target = new Date(`${dateStr}T${normalizedTime}`);
    if (isNaN(target.getTime())) return null;
    const diff = target - new Date();
    if (diff <= 0) return { expired: true, days: 0, hours: 0, mins: 0, secs: 0 };
    return {
        expired: false,
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        mins: Math.floor((diff % 3600000) / 60000),
        secs: Math.floor((diff % 60000) / 1000),
    };
}

function formatEventDate(dateStr) {
    if (!dateStr) return 'TBA';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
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
    const [enrollError, setEnrollError] = useState('');
    const [unavailableEventMsg, setUnavailableEventMsg] = useState('');
    const [filterDifficulty, setFilterDifficulty] = useState('All');
    const [filterStatus, setFilterStatus] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [countdowns, setCountdowns] = useState({});
    const [registrationDone, setRegistrationDone] = useState(null);

    // Load admin's Razorpay credentials for the selected event's institute
    const { isPaymentConfigured, activeGateway, paymentConfig, startRazorpayPayment, processing } = usePayment(
        enrollTarget?.instituteId || null
    );
    const useRazorpay = Boolean(
        enrollTarget && Number(enrollTarget.entryFee) > 0 && isPaymentConfigured && activeGateway === 'razorpay' && paymentConfig?.keyId
    );

    // 1. Subscribe to published events
    useEffect(() => {
        const q = query(collection(db, 'events'), where('published', '==', true), where('visibility', '==', 'public'));
        const unsub = onSnapshot(q, (snap) => {
            const evts = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(event => event.visibility !== 'private' && !['draft', 'archived', 'cancelled'].includes(event.status));
            evts.sort((a, b) => (a.eventDate || '').localeCompare(b.eventDate || ''));
            setEvents(evts);
            setLoading(false);
        }, (err) => {
            console.error('Events load error:', err);
            setLoading(false);
        });
        return () => unsub();
    }, []);

    const openEnrollModal = useCallback((event) => {
        setEnrollTarget(event);
        setEnrollForm({
            name: student?.name || '',
            phone: student?.phone || '',
            email: student?.email || '',
            studentId: student?.studentId || student?.id || '',
            utrNumber: '',
            screenshotUrl: '',
        });
        setEnrollError('');
    }, [student]);
    const opened = useRef(null);
    // Auto-open modal when ?register= is passed; show clear notice if event was deleted/unavailable
    useEffect(() => {
        if (!registerParam) { opened.current = null; return; }
        if (loading || enrollTarget || opened.current === registerParam) return;
        let target = events.find(e => e.id === registerParam);
        if (!target && (registerParam === 'true' || registerParam === 'open')) {
            target = events.find(e => e.status !== 'completed' && e.status !== 'cancelled') || events[0];
        }
        if (target) {
            setUnavailableEventMsg('');
            opened.current = registerParam;
            openEnrollModal(target);
        } else if (registerParam !== 'true' && registerParam !== 'open') {
            setUnavailableEventMsg('The event link you opened is no longer available (it may have been deleted, cancelled, or unpublished).');
        }
    }, [registerParam, events, loading, enrollTarget, openEnrollModal]);

    // 2. Subscribe to student enrollments
    useEffect(() => {
        const studentId = student?.id || student?.studentId;
        let unsubscribe = null;
        let cancelled = false;
        setExistingEnrollments([]);
        if (!studentId || !auth.currentUser) return undefined;
        auth.currentUser.getIdTokenResult().then(token => {
            if (cancelled || token.claims.role !== 'student' || token.claims.studentId !== studentId) return;
            const q = query(collection(db, 'event_enrollments'), where('studentId', '==', studentId));
            unsubscribe = onSnapshot(q, snap => {
                const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                setExistingEnrollments(list);
                setEnrolledIds(new Set(list.map(enrollment => enrollment.eventId)));
            });
        }).catch(() => {});
        return () => {
            cancelled = true;
            unsubscribe?.();
        };
    }, [student?.id, student?.studentId]);

    // 3. Countdown ticker
    useEffect(() => {
        const tick = () => {
            const next = {};
            events.forEach(ev => {
                next[ev.id] = getCountdown(ev.eventDate, ev.eventTime);
            });
            setCountdowns(next);
        };
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [events]);



    const handleScreenshotUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 400 * 1024) {
            setEnrollError('Payment screenshot must be 400 KB or smaller. You can enter the UTR instead.');
            e.target.value = '';
            return;
        }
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

    // Unified Registration Submit: Free -> Direct | Paid + Razorpay -> Checkout | Paid Fallback -> Manual UPI
    const handleSubmitRegistration = async (e) => {
        e.preventDefault();
        if (!enrollTarget) return;

        const name = enrollForm.name.trim();
        const phone = enrollForm.phone.trim();
        const email = enrollForm.email.trim();
        if (!name || !phone) {
            setEnrollError('Please enter your full name and mobile number.');
            return;
        }

        const fee = Number(enrollTarget.entryFee) || 0;
        const isPaid = fee > 0;

        const studentProfile = student || {
            id: enrollForm.studentId.trim().toUpperCase() || phone || `GUEST_${Date.now()}`,
            name,
        };

        const eligibility = validateEnrollmentEligibility({
            event: enrollTarget,
            student: studentProfile,
            existingEnrollments,
        });
        if (!eligibility.eligible) {
            setEnrollError(eligibility.reason);
            return;
        }

        if (isPaid && !useRazorpay && !enrollForm.screenshotUrl) {
            setEnrollError('Please upload your UPI payment screenshot to continue.');
            return;
        }

        setEnrolling(true);
        setEnrollError('');

        try {
            let paymentId = null;
            let orderId = null;
            let paymentMethod = 'free';
            let paymentStatus = 'paid';
            let status = 'confirmed';

            if (isPaid && useRazorpay) {
                const payRes = await startRazorpayPayment({
                    amount: fee,
                    description: `Entry Fee — ${enrollTarget.title}`,
                    prefillName: name,
                    prefillEmail: email,
                    prefillPhone: phone,
                    metadata: {
                        eventId: enrollTarget.id,
                        eventTitle: enrollTarget.title,
                        studentId: studentProfile.id,
                    },
                    instituteId: enrollTarget.instituteId || null,
                });
                paymentId = payRes.paymentId;
                orderId = payRes.orderId;
                paymentMethod = 'razorpay';
                paymentStatus = 'paid';
                status = 'confirmed';

                // Log payment record for admin finance tracking
                const payRecord = {
                    eventId: enrollTarget.id,
                    eventTitle: enrollTarget.title,
                    studentId: studentProfile.id,
                    name,
                    email,
                    phone,
                    amount: fee,
                    currency: 'INR',
                    gateway: 'razorpay',
                    paymentId,
                    orderId,
                    status: 'paid',
                    createdAt: new Date().toISOString(),
                };
                if (enrollTarget.instituteId) {
                    await addDoc(collection(db, 'institutes', enrollTarget.instituteId, 'payments'), payRecord).catch(() => {});
                } else {
                    await addDoc(collection(db, 'payments'), payRecord).catch(() => {});
                }
            } else if (isPaid) {
                paymentMethod = 'manual_upi';
                paymentStatus = 'pending_verification';
                status = 'pending_verification';
            }

            const enrollmentData = {
                eventId: enrollTarget.id,
                eventTitle: enrollTarget.title,
                studentId: studentProfile.id,
                name,
                phone,
                email,
                amount: fee,
                entryFee: fee,
                paymentMethod,
                paymentStatus,
                status,
                paymentId: paymentId || null,
                orderId: orderId || null,
                utrNumber: enrollForm.utrNumber.trim() || null,
                screenshotUrl: useRazorpay ? null : (enrollForm.screenshotUrl || null),
                instituteId: enrollTarget.instituteId || null,
                createdAt: new Date().toISOString(),
                enrolledAt: new Date().toISOString(),
            };

            const registerForEvent = httpsCallable(functions, 'registerForEvent');
            const registration = await registerForEvent({
                eventId: enrollTarget.id,
                studentId: studentProfile.id,
                name,
                phone,
                email,
                paymentMethod,
                paymentId,
                orderId,
                utrNumber: enrollForm.utrNumber.trim(),
                screenshotUrl: enrollForm.screenshotUrl || '',
            });

            setEnrolledIds(prev => new Set([...prev, enrollTarget.id]));
            setRegistrationDone({ event: enrollTarget, data: { ...enrollmentData, id: registration.data.registrationId, status: registration.data.status } });
            setEnrollTarget(null);
        } catch (err) {
            setEnrollError(err.message || 'Could not complete registration. Please try again.');
        } finally {
            setEnrolling(false);
        }
    };

    const filteredEvents = useMemo(() => {
        return events.filter(ev => {
            if (filterDifficulty !== 'All' && ev.difficulty !== filterDifficulty) return false;
            if (filterStatus !== 'all' && (ev.status || EVENT_STATES.PUBLISHED) !== filterStatus) return false;
            if (searchParams.get('event') && ev.id !== searchParams.get('event')) return false;
            if (searchQuery && !ev.title?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
            return true;
        });
    }, [events, filterDifficulty, filterStatus, searchQuery, searchParams]);

    const liveCount = events.filter(e => e.status === EVENT_STATES.LIVE).length;
    const openCount = events.filter(e => e.status === EVENT_STATES.REGISTRATION_OPEN || e.status === EVENT_STATES.PUBLISHED).length;

    const statusMeta = (ev) => {
        if (ev.status === EVENT_STATES.LIVE) {
            return { label: 'Live Now', color: '#dc2626', bg: 'rgba(220,38,38,0.1)', border: 'rgba(220,38,38,0.28)' };
        }
        if (ev.status === EVENT_STATES.COMPLETED) {
            return { label: 'Completed', color: 'var(--text-muted)', bg: 'var(--bg-input)', border: 'var(--bg-glass-border)' };
        }
        if (ev.status === EVENT_STATES.REGISTRATION_CLOSED) {
            return { label: 'Registration Closed', color: '#b45309', bg: 'rgba(217,119,6,0.1)', border: 'rgba(217,119,6,0.28)' };
        }
        if (ev.status === EVENT_STATES.SCHEDULED) {
            return { label: 'Scheduled', color: '#4f46e5', bg: 'rgba(79,70,229,0.1)', border: 'rgba(79,70,229,0.28)' };
        }
        return { label: 'Open', color: 'var(--accent-success)', bg: 'rgba(5,150,105,0.1)', border: 'rgba(5,150,105,0.28)' };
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
        color: 'var(--text-secondary)',
        marginBottom: '6px',
    };

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1160px', padding: '32px 20px 64px' }}>
            <Seo
                title="Events & Tournaments | Z Typers"
                description="Register for live typing championships and official academy events."
            />

            {/* Header */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                flexWrap: 'wrap',
                gap: '20px',
                paddingBottom: '24px',
                marginBottom: '24px',
                borderBottom: '1px solid var(--bg-glass-border)',
            }}>
                <div>
                    <div style={{ fontSize: '12px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '6px' }}>
                        Competitions & Schedule
                    </div>
                    <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 4vw, 34px)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                        Upcoming Events
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14.5px', marginTop: '6px', maxWidth: '560px', lineHeight: 1.55 }}>
                        Browse active typing contests, register directly, and track results in real time.
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
                    <div>
                        <div style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>{liveCount}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>Live</div>
                    </div>
                    <div style={{ width: '1px', height: '28px', background: 'var(--bg-glass-border)' }} />
                    <div>
                        <div style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>{openCount}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>Open</div>
                    </div>
                    <div style={{ width: '1px', height: '28px', background: 'var(--bg-glass-border)' }} />
                    <div>
                        <div style={{ fontSize: '22px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)', lineHeight: 1.1 }}>{events.length}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 500 }}>Total</div>
                    </div>
                </div>
            </div>

            {unavailableEventMsg && (
                <div role="alert" style={{
                    padding: '14px 18px', borderRadius: '12px', marginBottom: '20px',
                    background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.28)',
                    color: 'var(--accent-danger)', fontSize: '13.5px', fontWeight: 500,
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px',
                }}>
                    <span>{unavailableEventMsg}</span>
                    <button type="button" onClick={() => setUnavailableEventMsg('')} className="btn btn-secondary btn-sm">Dismiss</button>
                </div>
            )}

            {/* Filter Toolbar */}
            <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '28px',
            }}>
                <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '400px' }}>
                    <FiSearch size={15} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                        type="text"
                        placeholder="Search events..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{ ...inputStyle, paddingLeft: '38px', background: 'var(--bg-secondary)' }}
                    />
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <select
                        value={filterDifficulty}
                        onChange={e => setFilterDifficulty(e.target.value)}
                        style={{ ...inputStyle, width: 'auto', minWidth: '136px', background: 'var(--bg-secondary)', cursor: 'pointer' }}
                    >
                        <option value="All">All Levels</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>

                    <select
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value)}
                        style={{ ...inputStyle, width: 'auto', minWidth: '150px', background: 'var(--bg-secondary)', cursor: 'pointer' }}
                    >
                        <option value="all">All Status</option>
                        <option value={EVENT_STATES.REGISTRATION_OPEN}>Registration Open</option>
                        <option value={EVENT_STATES.LIVE}>Live Now</option>
                        <option value={EVENT_STATES.COMPLETED}>Completed</option>
                    </select>
                </div>
            </div>

            {/* Event Cards Grid */}
            {loading ? (
                <div style={{
                    padding: '64px 20px', textAlign: 'center', color: 'var(--text-muted)',
                    background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)', borderRadius: '14px',
                }}>
                    Loading events...
                </div>
            ) : filteredEvents.length === 0 ? (
                <div style={{
                    padding: '64px 24px', textAlign: 'center',
                    background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)', borderRadius: '14px',
                }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: '20px', color: 'var(--text-primary)', marginBottom: '8px' }}>
                        No events found
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '420px', margin: '0 auto 20px', lineHeight: 1.55 }}>
                        No published events match your filters right now. You can still practice or view the live arena.
                    </p>
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        <Link to="/practice" className="btn btn-primary"><FiPlay size={14} /> Practice</Link>
                        <Link to="/live" className="btn btn-secondary">Live Arena</Link>
                    </div>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '20px' }}>
                    {searchParams.has('event') && <Link to="/events">See all events</Link>}
                    {filteredEvents.map(ev => {
                        const isEnrolled = enrolledIds.has(ev.id);
                        const isLive = ev.status === EVENT_STATES.LIVE;
                        const isCompleted = ev.status === EVENT_STATES.COMPLETED;
                        const isFull = ev.maxParticipants && (Number(ev.currentParticipants) || 0) >= Number(ev.maxParticipants);
                        const cd = countdowns[ev.id];
                        const fee = Number(ev.entryFee) || 0;
                        const meta = statusMeta(ev);
                        const participants = Number(ev.currentParticipants) || 0;
                        const maxP = Number(ev.maxParticipants) || 0;

                        return (
                            <article key={ev.id} style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                background: 'var(--bg-secondary)',
                                border: `1px solid ${isLive ? 'rgba(220,38,38,0.35)' : 'var(--bg-glass-border)'}`,
                                borderRadius: '14px',
                                padding: '22px',
                                boxShadow: 'var(--shadow-sm)',
                            }}>
                                <div>
                                    {/* Top Row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                                        <span style={{
                                            display: 'inline-flex', alignItems: 'center', gap: '6px',
                                            padding: '3px 10px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 500,
                                            color: meta.color, background: meta.bg, border: `1px solid ${meta.border}`,
                                        }}>
                                            {isLive && <span className="live-pulse" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#dc2626' }} />}
                                            {meta.label}
                                        </span>
                                        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)' }}>
                                            {ev.difficulty || 'Medium'} • {Math.round((ev.duration || 600) / 60)} min
                                        </span>
                                    </div>

                                    <h3 style={{
                                        fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: '18.5px',
                                        color: 'var(--text-primary)', margin: '0 0 8px', lineHeight: 1.3,
                                    }}>
                                        {ev.title}
                                    </h3>

                                    {ev.description && (
                                        <p style={{
                                            fontSize: '13.5px', color: 'var(--text-secondary)',
                                            margin: '0 0 16px', lineHeight: 1.55,
                                            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                                        }}>
                                            {ev.description}
                                        </p>
                                    )}

                                    {/* Schedule Metadata */}
                                    <div style={{
                                        display: 'flex', flexWrap: 'wrap', gap: '14px',
                                        fontSize: '12.5px', color: 'var(--text-secondary)',
                                        marginBottom: '16px',
                                    }}>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                            <FiCalendar size={13} style={{ color: 'var(--text-muted)' }} /> {formatEventDate(ev.eventDate)}
                                        </span>
                                        {ev.eventTime && (
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                                <FiClock size={13} style={{ color: 'var(--text-muted)' }} /> {ev.eventTime}
                                            </span>
                                        )}
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                                            <FiUsers size={13} style={{ color: 'var(--text-muted)' }} /> {participants}{maxP ? ` / ${maxP}` : ''} joined
                                        </span>
                                    </div>

                                    {/* Fee & Prize Strip */}
                                    <div style={{
                                        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px',
                                        padding: '12px 14px', borderRadius: '10px',
                                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                                        marginBottom: '16px',
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '2px' }}>Prize Pool</div>
                                            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
                                                {ev.prize ? `₹${Number(ev.prize).toLocaleString('en-IN')}` : 'Certificate'}
                                            </div>
                                        </div>
                                        <div style={{ borderLeft: '1px solid var(--bg-glass-border)', paddingLeft: '12px' }}>
                                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '2px' }}>Entry Fee</div>
                                            <div style={{ fontSize: '16px', fontWeight: 600, color: fee > 0 ? 'var(--accent-primary)' : 'var(--accent-success)', fontFamily: 'var(--font-display)' }}>
                                                {fee > 0 ? `₹${fee}` : 'Free'}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Countdown */}
                                    {cd && !cd.expired && !isCompleted && (
                                        <div style={{
                                            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                            fontSize: '12px', color: 'var(--text-secondary)',
                                            padding: '8px 12px', borderRadius: '8px',
                                            border: '1px dashed var(--bg-glass-border)',
                                            marginBottom: '16px',
                                            fontFamily: 'var(--font-mono)',
                                        }}>
                                            <span style={{ fontFamily: 'var(--font-primary)', fontWeight: 600 }}>Starts in</span>
                                            <strong style={{ color: 'var(--text-primary)' }}>
                                                {cd.days}d : {String(cd.hours).padStart(2, '0')}h : {String(cd.mins).padStart(2, '0')}m : {String(cd.secs).padStart(2, '0')}s
                                            </strong>
                                        </div>
                                    )}
                                </div>

                                {(isLive || isCompleted) && ev.competitionId && (
                                    <Link to={`/leaderboard/${ev.competitionId}`} className="btn btn-secondary">
                                        <FiAward size={14} /> {isLive ? 'Live Standings' : 'Final Standings'}
                                    </Link>
                                )}
                                {/* Footer Action */}
                                <div style={{ paddingTop: '14px', borderTop: '1px solid var(--bg-glass-border)' }}>
                                    {isEnrolled ? (
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <div style={{
                                                flex: 1, height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px',
                                                borderRadius: '10px', background: 'rgba(5,150,105,0.1)', border: '1px solid rgba(5,150,105,0.25)',
                                                color: 'var(--accent-success)', fontSize: '13px', fontWeight: 500,
                                            }}>
                                                <FiCheckCircle size={14} /> Enrolled
                                            </div>
                                            {isLive && ev.competitionId && (
                                                <Link to={`/compete/${ev.competitionId}`} className="btn btn-primary" style={{ height: '40px', padding: '0 16px' }}>
                                                    <FiPlay size={14} /> Join
                                                </Link>
                                            )}
                                        </div>
                                    ) : isLive || isCompleted ? (
                                        <span>{isLive ? 'Competition in progress' : 'Competition completed'}</span>
                                    ) : isFull ? (
                                        <button disabled className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center', height: '40px', opacity: 0.6, cursor: 'not-allowed' }}>
                                            Seats Full
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => openEnrollModal(ev)}
                                            className="btn btn-primary"
                                            style={{ width: '100%', justifyContent: 'center', height: '42px' }}
                                        >
                                            <FiUserPlus size={15} /> {isLive ? 'Join Live Event' : 'Enroll Now'}{fee > 0 ? ` • ₹${fee}` : ' • Free'}
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}

            {/* ════════════════════ ENROLLMENT & CHECKOUT MODAL ════════════════════ */}
            {enrollTarget && (
                <div
                    style={{
                        position: 'fixed', inset: 0, zIndex: 9999,
                        background: 'rgba(0, 0, 0, 0.58)', backdropFilter: 'blur(4px)',
                        display: 'flex', justifyContent: 'center', alignItems: 'center',
                        padding: '20px 16px',
                    }}
                    onClick={() => !enrolling && !processing && setEnrollTarget(null)}
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto',
                            background: 'var(--bg-secondary)',
                            border: '1px solid var(--bg-glass-border)',
                            borderRadius: '16px',
                            boxShadow: 'var(--shadow-lg)',
                        }}
                    >
                        {/* Modal Header */}
                        <div style={{
                            padding: '20px 24px',
                            borderBottom: '1px solid var(--bg-glass-border)',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px',
                        }}>
                            <div>
                                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '19px', color: 'var(--text-primary)', margin: 0 }}>
                                    Event Enrollment
                                </h2>
                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                                    {enrollTarget.title}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEnrollTarget(null)}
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

                        <form onSubmit={handleSubmitRegistration} style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {enrollError && (
                                <div style={{
                                    padding: '10px 14px', borderRadius: '10px',
                                    background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.28)',
                                    color: 'var(--accent-danger)', fontSize: '13px', fontWeight: 600,
                                }}>
                                    {enrollError}
                                </div>
                            )}

                            <div>
                                <label style={labelStyle}>Full Name *</label>
                                <input
                                    type="text"
                                    placeholder="Enter participant name"
                                    value={enrollForm.name}
                                    onChange={e => setEnrollForm(prev => ({ ...prev, name: e.target.value }))}
                                    required
                                    style={inputStyle}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                                <div>
                                    <label style={labelStyle}>Mobile / WhatsApp *</label>
                                    <input
                                        type="tel"
                                        placeholder="10-digit mobile number"
                                        value={enrollForm.phone}
                                        onChange={e => setEnrollForm(prev => ({ ...prev, phone: e.target.value }))}
                                        required
                                        style={inputStyle}
                                    />
                                </div>
                                <div>
                                    <label style={labelStyle}>Email (optional)</label>
                                    <input
                                        type="email"
                                        placeholder="name@example.com"
                                        value={enrollForm.email}
                                        onChange={e => setEnrollForm(prev => ({ ...prev, email: e.target.value }))}
                                        style={inputStyle}
                                    />
                                </div>
                            </div>

                            <div>
                                <label style={labelStyle}>Student ID (if already enrolled)</label>
                                <input
                                    type="text"
                                    placeholder="e.g. STU2408001 (optional)"
                                    value={enrollForm.studentId}
                                    onChange={e => setEnrollForm(prev => ({ ...prev, studentId: e.target.value }))}
                                    style={{ ...inputStyle, fontFamily: 'var(--font-mono)' }}
                                />
                            </div>

                            {/* Payment Section */}
                            {Number(enrollTarget.entryFee) > 0 ? (
                                useRazorpay ? (
                                    <div style={{
                                        padding: '16px', borderRadius: '12px',
                                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontWeight: 500, fontSize: '13.5px', color: 'var(--text-primary)' }}>
                                                <FiCreditCard size={15} style={{ color: 'var(--accent-primary)' }} /> Razorpay Checkout
                                            </span>
                                            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '16px', color: 'var(--text-primary)' }}>
                                                ₹{enrollTarget.entryFee}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                                            <FiShield size={13} style={{ color: 'var(--accent-success)', flexShrink: 0 }} />
                                            Checkout uses the admin&apos;s connected Razorpay account ({paymentConfig?.paymentMode === 'live' ? 'Live' : 'Test'} mode). Supports UPI, Cards & NetBanking.
                                        </div>
                                    </div>
                                ) : (
                                    <div style={{
                                        padding: '16px', borderRadius: '12px',
                                        background: 'var(--bg-input)', border: '1px solid var(--bg-glass-border)',
                                        display: 'flex', flexDirection: 'column', gap: '12px',
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontWeight: 500, fontSize: '13.5px', color: 'var(--text-primary)' }}>Manual UPI Payment</span>
                                            <span style={{ fontWeight: 600, fontSize: '15px', color: 'var(--accent-success)' }}>₹{enrollTarget.entryFee}</span>
                                        </div>

                                        <div style={{
                                            display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px',
                                            padding: '10px 12px', borderRadius: '8px',
                                            background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                                        }}>
                                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 500, color: 'var(--text-primary)' }}>
                                                {enrollTarget.upiId || 'Not configured'}
                                            </span>
                                            {enrollTarget.upiId && (
                                                <button type="button" onClick={() => handleCopyUpi(enrollTarget.upiId)} className="btn btn-secondary btn-sm">
                                                    {copiedUpi ? <><FiCheck size={12} /> Copied</> : <><FiCopy size={12} /> Copy</>}
                                                </button>
                                            )}
                                        </div>

                                        {enrollTarget.qrCodeUrl && (
                                            <div style={{ textAlign: 'center' }}>
                                                <img
                                                    src={enrollTarget.qrCodeUrl}
                                                    alt="UPI QR Code"
                                                    style={{ maxWidth: '150px', borderRadius: '10px', border: '1px solid var(--bg-glass-border)', background: '#fff', padding: '6px' }}
                                                />
                                            </div>
                                        )}

                                        <div>
                                            <label style={{ ...labelStyle, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <FiImage size={13} /> Payment Screenshot *
                                            </label>
                                            <input type="file" accept="image/*" onChange={handleScreenshotUpload} style={{ fontSize: '13px', color: 'var(--text-secondary)' }} />
                                            {enrollForm.screenshotUrl && (
                                                <div style={{ marginTop: '6px', fontSize: '12px', color: 'var(--accent-success)', fontWeight: 600 }}>
                                                    Screenshot attached
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <label style={labelStyle}>UTR / Reference Number (optional)</label>
                                            <input
                                                type="text"
                                                placeholder="12-digit UTR number"
                                                value={enrollForm.utrNumber}
                                                onChange={e => setEnrollForm(prev => ({ ...prev, utrNumber: e.target.value }))}
                                                style={{ ...inputStyle, fontFamily: 'var(--font-mono)', background: 'var(--bg-secondary)' }}
                                            />
                                        </div>
                                    </div>
                                )
                            ) : (
                                <div style={{
                                    padding: '12px 14px', borderRadius: '10px',
                                    background: 'rgba(5,150,105,0.08)', border: '1px solid rgba(5,150,105,0.25)',
                                    color: 'var(--accent-success)', fontSize: '13px', fontWeight: 600,
                                    display: 'flex', alignItems: 'center', gap: '8px',
                                }}>
                                    <FiCheckCircle size={15} /> Free event — instant confirmation on submit.
                                </div>
                            )}

                            {/* Footer */}
                            <div style={{
                                display: 'flex', justifyContent: 'flex-end', gap: '10px',
                                paddingTop: '14px', borderTop: '1px solid var(--bg-glass-border)',
                            }}>
                                <button type="button" onClick={() => setEnrollTarget(null)} className="btn btn-secondary" disabled={enrolling || processing}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary" disabled={enrolling || processing}>
                                    {enrolling || processing
                                        ? 'Processing...'
                                        : Number(enrollTarget.entryFee) > 0 && useRazorpay
                                            ? <><FiCreditCard size={15} /> Pay ₹{enrollTarget.entryFee} with Razorpay</>
                                            : <><FiCheck size={15} /> Submit Enrollment</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ════════════════════ SUCCESS MODAL ════════════════════ */}
            {registrationDone && (
                <div
                    style={{
                        position: 'fixed', inset: 0, zIndex: 9999,
                        background: 'rgba(0, 0, 0, 0.58)', backdropFilter: 'blur(4px)',
                        display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px',
                    }}
                    onClick={() => setRegistrationDone(null)}
                >
                    <div
                        onClick={e => e.stopPropagation()}
                        style={{
                            maxWidth: '460px', width: '100%', textAlign: 'center',
                            background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                            borderRadius: '16px', padding: '32px 26px', boxShadow: 'var(--shadow-lg)',
                        }}
                    >
                        <div style={{
                            width: '52px', height: '52px', borderRadius: '50%', margin: '0 auto 14px',
                            background: 'rgba(5,150,105,0.12)', color: 'var(--accent-success)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <FiCheckCircle size={26} />
                        </div>
                        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '21px', color: 'var(--text-primary)', margin: '0 0 8px' }}>
                            {registrationDone.data.paymentStatus === 'paid' ? 'Enrollment Confirmed' : 'Enrollment Submitted'}
                        </h2>
                        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.55 }}>
                            Registered for <strong style={{ color: 'var(--text-primary)' }}>{registrationDone.event.title}</strong>.
                            {registrationDone.data.paymentId && (
                                <span style={{ display: 'block', marginTop: '6px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--text-muted)' }}>
                                    Payment ID: {registrationDone.data.paymentId}
                                </span>
                            )}
                            {registrationDone.data.paymentStatus === 'pending_verification' && (
                                <span style={{ display: 'block', marginTop: '6px' }}>
                                    Admin will verify your payment proof and confirm your slot.
                                </span>
                            )}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <button
                                type="button"
                                className="btn btn-primary"
                                style={{ width: '100%', justifyContent: 'center' }}
                                onClick={() => downloadReceipt({
                                    eventTitle: registrationDone.event.title,
                                    amount: registrationDone.data.amount,
                                    paymentId: registrationDone.data.paymentId || registrationDone.data.utrNumber,
                                    orderId: registrationDone.data.orderId,
                                    name: registrationDone.data.name,
                                    email: registrationDone.data.email,
                                    phone: registrationDone.data.phone,
                                    method: registrationDone.data.paymentMethod,
                                })}
                            >
                                <FiDownload size={14} /> Download Receipt
                            </button>

                            {registrationDone.event.whatsappPhone && (
                                <a
                                    href={`https://wa.me/${registrationDone.event.whatsappPhone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hello, I enrolled for ${registrationDone.event.title}. Name: ${registrationDone.data.name}`)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn btn-secondary"
                                    style={{ width: '100%', justifyContent: 'center' }}
                                >
                                    <FiSmartphone size={14} /> Contact Admin on WhatsApp
                                </a>
                            )}

                            <button type="button" onClick={() => setRegistrationDone(null)} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
