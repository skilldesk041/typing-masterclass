import { useState, useEffect, useMemo } from 'react';
import { collection, query, where, onSnapshot, doc, setDoc, deleteDoc, addDoc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import {
    EVENT_STATES, canTransitionEvent
} from '../../lib/eventLifecycle';
import {
    FiPlus, FiEdit2, FiTrash2, FiCalendar, FiDollarSign, FiUsers, FiClock,
    FiSave, FiX, FiEye, FiEyeOff, FiZap, FiBarChart2, FiPlay, FiPause,
    FiCheckCircle, FiCopy, FiSlash, FiAlertTriangle, FiArrowRight, FiCheck,
    FiCreditCard, FiSmartphone, FiImage, FiExternalLink, FiSearch, FiFilter, FiArrowLeft
} from 'react-icons/fi';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

const STATUS_CONFIG = {
    [EVENT_STATES.DRAFT]: { label: 'Draft', color: '#64748b', bg: 'rgba(100,116,139,0.15)', border: 'rgba(100,116,139,0.3)' },
    [EVENT_STATES.PUBLISHED]: { label: 'Published', color: '#0ea5e9', bg: 'rgba(14,165,233,0.15)', border: 'rgba(14,165,233,0.3)' },
    [EVENT_STATES.REGISTRATION_OPEN]: { label: 'Registration Open', color: '#10b981', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.3)' },
    [EVENT_STATES.REGISTRATION_CLOSED]: { label: 'Registration Closed', color: '#f59e0b', bg: 'rgba(245,158,11,0.15)', border: 'rgba(245,158,11,0.3)' },
    [EVENT_STATES.SCHEDULED]: { label: 'Scheduled', color: '#8b5cf6', bg: 'rgba(139,92,246,0.15)', border: 'rgba(139,92,246,0.3)' },
    [EVENT_STATES.LIVE]: { label: '🔴 LIVE', color: '#ef4444', bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.3)' },
    [EVENT_STATES.COMPLETED]: { label: '✓ Completed', color: '#059669', bg: 'rgba(5,150,105,0.15)', border: 'rgba(5,150,105,0.3)' },
    [EVENT_STATES.CANCELLED]: { label: 'Cancelled', color: '#dc2626', bg: 'rgba(220,38,38,0.15)', border: 'rgba(220,38,38,0.3)' },
};

function EventModal({ event, onSave, onClose, saving }) {
    const [title, setTitle] = useState(event?.title || '');
    const [description, setDescription] = useState(event?.description || '');
    const [eventDate, setEventDate] = useState(event?.eventDate || '');
    const [eventTime, setEventTime] = useState(event?.eventTime || '');
    const [registrationDeadline, setRegistrationDeadline] = useState(event?.registrationDeadline || '');
    const [duration, setDuration] = useState(event ? (event.duration ? event.duration / 60 : 1) : 1);
    const [prize, setPrize] = useState(event?.prize || '');
    const [difficulty, setDifficulty] = useState(event?.difficulty || 'Medium');
    const [maxParticipants, setMaxParticipants] = useState(event?.maxParticipants || '');
    const [entryFee, setEntryFee] = useState(event?.entryFee || '');
    const [published, setPublished] = useState(event?.published || false);
    const [scheduledStart, setScheduledStart] = useState(event?.scheduledStart || '');
    const [eventStatus, setEventStatus] = useState(event?.status || EVENT_STATES.DRAFT);

    // Manual UPI Payment Details
    const [upiId, setUpiId] = useState(event?.upiId || '');
    const [qrCodeUrl, setQrCodeUrl] = useState(event?.qrCodeUrl || '');
    const [payeeName, setPayeeName] = useState(event?.payeeName || 'Z Typers Academy');
    const [whatsappPhone, setWhatsappPhone] = useState(event?.whatsappPhone || '');
    const [paymentNotes, setPaymentNotes] = useState(event?.paymentNotes || '');

    const handleQrUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (evt) => {
            setQrCodeUrl(evt.target.result);
        };
        reader.readAsDataURL(file);
    };

    const handleSubmit = () => {
        if (!title.trim() || !eventDate) return;
        onSave({
            title: title.trim(),
            description: description.trim(),
            eventDate, eventTime,
            registrationDeadline: registrationDeadline || '',
            duration: (Number(duration) || 1) * 60,
            prize: prize ? Number(prize) : 0,
            difficulty,
            maxParticipants: maxParticipants ? Number(maxParticipants) : 0,
            entryFee: entryFee ? Number(entryFee) : 0,
            published,
            scheduledStart: scheduledStart || '',
            status: eventStatus,
            upiId: upiId.trim(),
            qrCodeUrl,
            payeeName: payeeName.trim(),
            whatsappPhone: whatsappPhone.trim(),
            paymentNotes: paymentNotes.trim(),
        }, event?.id);
    };

    return (
        <div style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
            display: 'flex', justifyContent: 'center', alignItems: 'center',
            padding: '20px',
        }} onClick={onClose}>
            <div onClick={e => e.stopPropagation()} style={{
                width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto',
                background: 'var(--bg-glass)', backdropFilter: 'blur(24px)',
                border: '1px solid var(--bg-glass-border)', borderRadius: '20px',
                padding: '28px', boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px', margin: 0 }}>
                        {event ? '✏️ Edit Event' : '🆕 Create New Tournament Event'}
                    </h2>
                    <button onClick={onClose} className="btn-icon"><FiX size={16} /></button>
                </div>

                <div className="form-row">
                    <div className="form-group" style={{ flex: 2 }}>
                        <label className="input-label">Event Title *</label>
                        <input type="text" className="input" value={title} onChange={e => setTitle(e.target.value)}
                            placeholder="e.g. National Speed Typing Cup" required />
                    </div>
                    <div className="form-group" style={{ flex: 1 }}>
                        <label className="input-label">Difficulty</label>
                        <select className="input" value={difficulty} onChange={e => setDifficulty(e.target.value)}
                            style={{ background: 'var(--bg-input)', color: 'var(--text-primary)' }}>
                            {DIFFICULTIES.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                    </div>
                </div>

                <div className="form-group">
                    <label className="input-label">Description</label>
                    <textarea className="input" value={description} onChange={e => setDescription(e.target.value)}
                        placeholder="Official tournament details, rules and prize pool info..." rows={2}
                        style={{ minHeight: '60px', background: 'var(--bg-input)', color: 'var(--text-primary)' }} />
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="input-label"><FiCalendar size={12} /> Event Date *</label>
                        <input type="date" className="input" value={eventDate} onChange={e => setEventDate(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label className="input-label"><FiClock size={12} /> Event Time</label>
                        <input type="time" className="input" value={eventTime} onChange={e => setEventTime(e.target.value)} />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="input-label"><FiClock size={12} /> Registration Deadline</label>
                        <input type="datetime-local" className="input" value={registrationDeadline} onChange={e => setRegistrationDeadline(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="input-label"><FiClock size={12} /> Duration (minutes)</label>
                        <input type="number" className="input" value={duration} onChange={e => setDuration(e.target.value)} min={0.5} step={0.5} />
                    </div>
                </div>

                <div className="form-row">
                    <div className="form-group">
                        <label className="input-label"><FiDollarSign size={12} /> Prize Pool (₹)</label>
                        <input type="number" className="input" value={prize} onChange={e => setPrize(e.target.value)} placeholder="0" min={0} />
                    </div>
                    <div className="form-group">
                        <label className="input-label"><FiDollarSign size={12} /> Entry Fee (₹)</label>
                        <input type="number" className="input" value={entryFee} onChange={e => setEntryFee(e.target.value)} placeholder="0 = Free" min={0} />
                    </div>
                    <div className="form-group">
                        <label className="input-label"><FiUsers size={12} /> Max Capacity</label>
                        <input type="number" className="input" value={maxParticipants} onChange={e => setMaxParticipants(e.target.value)} placeholder="0 = Unlimited" min={0} />
                    </div>
                </div>

                {/* Manual UPI Payment Configuration Section */}
                <div style={{ margin: '20px 0', padding: '16px', background: 'rgba(124,58,237,0.06)', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(124,58,237,0.2)' }}>
                    <h3 style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-primary)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        💳 Manual UPI Payment Settings (For Paid Registration)
                    </h3>

                    <div className="form-row">
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="input-label">Admin UPI ID</label>
                            <input
                                type="text"
                                className="input"
                                placeholder="e.g. 9876543210@paytm or academy@upi"
                                value={upiId}
                                onChange={e => setUpiId(e.target.value)}
                            />
                        </div>

                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="input-label">Payment Receiver Name</label>
                            <input
                                type="text"
                                className="input"
                                placeholder="e.g. Z Typers Academy"
                                value={payeeName}
                                onChange={e => setPayeeName(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="input-label">WhatsApp Number for Screenshot</label>
                            <input
                                type="tel"
                                className="input"
                                placeholder="e.g. +91 98765 43210"
                                value={whatsappPhone}
                                onChange={e => setWhatsappPhone(e.target.value)}
                            />
                        </div>

                        <div className="form-group" style={{ flex: 1 }}>
                            <label className="input-label">Upload UPI QR Code</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleQrUpload}
                                    style={{ fontSize: '12px' }}
                                />
                                {qrCodeUrl && (
                                    <img src={qrCodeUrl} alt="QR Preview" style={{ width: '36px', height: '36px', borderRadius: '4px', border: '1px solid var(--bg-glass-border)' }} />
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="input-label">Payment Instructions (Optional)</label>
                        <input
                            type="text"
                            className="input"
                            placeholder="e.g. Scan QR, pay ₹100, upload screenshot and add UTR number."
                            value={paymentNotes}
                            onChange={e => setPaymentNotes(e.target.value)}
                        />
                    </div>
                </div>

                {/* State selector */}
                <div className="form-group">
                    <label className="input-label">Event Lifecycle State</label>
                    <select className="input" value={eventStatus} onChange={e => setEventStatus(e.target.value)}
                        style={{ background: 'var(--bg-input)', color: 'var(--text-primary)' }}>
                        {Object.entries(EVENT_STATES).map(([k, v]) => (
                            <option key={k} value={v}>{STATUS_CONFIG[v]?.label || v}</option>
                        ))}
                    </select>
                </div>

                <button onClick={handleSubmit} className="btn btn-primary" disabled={saving || !title.trim() || !eventDate}
                    style={{ width: '100%', padding: '14px', marginTop: '10px', fontWeight: 700, justifyContent: 'center' }}>
                    {saving ? 'Saving...' : <><FiSave /> {event ? 'Save Changes' : 'Create Event'}</>}
                </button>
            </div>
        </div>
    );
}

function StatusBadge({ status }) {
    const s = STATUS_CONFIG[status] || STATUS_CONFIG[EVENT_STATES.DRAFT];
    return (
        <span style={{
            padding: '3px 10px', borderRadius: 'var(--radius-full)', fontSize: '11px',
            fontWeight: 700, background: s.bg, color: s.color, border: `1px solid ${s.border}`,
            display: 'inline-flex', alignItems: 'center', gap: '4px',
        }}>
            {s.label}
        </span>
    );
}

export default function EventManager() {
    const navigate = useNavigate();
    const { userData } = useAuth();
    const [events, setEvents] = useState([]);
    const [enrollments, setEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('events'); // 'events' | 'verifications'
    const [showModal, setShowModal] = useState(false);
    const [editingEvent, setEditingEvent] = useState(null);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [previewScreenshot, setPreviewScreenshot] = useState(null);
    const [verifyingId, setVerifyingId] = useState(null);
    const [actionMsg, setActionMsg] = useState('');

    const instituteId = userData?.instituteId || userData?.uid || 'default';

    // 1. Subscribe to Events
    useEffect(() => {
        let q = query(collection(db, 'events'), where('instituteId', '==', instituteId));
        const unsub = onSnapshot(q, (snap) => {
            let evts = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            if (evts.length === 0 && instituteId !== 'default') {
                getDocs(collection(db, 'events')).then(allSnap => {
                    setEvents(allSnap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
                    setLoading(false);
                }).catch(() => setLoading(false));
            } else {
                evts.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
                setEvents(evts);
                setLoading(false);
            }
        }, (err) => {
            console.error('Event listener error:', err);
            getDocs(collection(db, 'events')).then(snap => {
                setEvents(snap.docs.map(d => ({ id: d.id, ...d.data() })));
                setLoading(false);
            }).catch(() => setLoading(false));
        });

        return () => unsub();
    }, [instituteId]);

    // 2. Subscribe to Event Enrollments (for Manual Payment Verifications)
    useEffect(() => {
        const qEnrollments = query(collection(db, 'event_enrollments'));
        const unsubEnroll = onSnapshot(qEnrollments, (snap) => {
            const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
            setEnrollments(list);
        });

        return () => unsubEnroll();
    }, []);

    const handleSave = async (data, editId) => {
        setSaving(true);
        const payload = {
            ...data,
            instituteId,
            published: data.status !== EVENT_STATES.DRAFT,
            updatedAt: new Date().toISOString(),
        };
        try {
            if (editId) {
                await setDoc(doc(db, 'events', editId), payload, { merge: true });
                setActionMsg('✓ Event updated successfully!');
            } else {
                payload.createdAt = new Date().toISOString();
                payload.currentParticipants = 0;
                await addDoc(collection(db, 'events'), payload);
                setActionMsg('✓ New tournament event created!');
            }
            setShowModal(false);
            setEditingEvent(null);
            setTimeout(() => setActionMsg(''), 3000);
        } catch (err) { alert('Error: ' + err.message); }
        setSaving(false);
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this event?')) return;
        try {
            await deleteDoc(doc(db, 'events', id));
            setDeleteConfirm(null);
            setActionMsg('✓ Event deleted.');
            setTimeout(() => setActionMsg(''), 3000);
        } catch (err) { alert('Error: ' + err.message); }
    };

    const handleTransitionState = async (ev, targetStatus) => {
        const currentStatus = ev.status || EVENT_STATES.DRAFT;
        if (!canTransitionEvent(currentStatus, targetStatus)) {
            alert(`Invalid state transition: Cannot transition event from "${currentStatus}" to "${targetStatus}".`);
            return;
        }

        try {
            await updateDoc(doc(db, 'events', ev.id), {
                status: targetStatus,
                published: targetStatus !== EVENT_STATES.DRAFT,
                updatedAt: new Date().toISOString(),
            });
            setActionMsg(`✓ Event transitioned to ${targetStatus}`);
            setTimeout(() => setActionMsg(''), 3000);
        } catch (err) { alert('Error: ' + err.message); }
    };

    // Launch Competition from Event
    const handleLaunchLiveCompetition = async (ev) => {
        if (!window.confirm(`Launch live competition for event "${ev.title}"?`)) return;

        try {
            const compRef = doc(collection(db, 'competitions'));
            await setDoc(compRef, {
                title: ev.title,
                eventId: ev.id,
                instituteId,
                duration: ev.duration || 60,
                difficulty: ev.difficulty || 'Medium',
                status: 'active',
                startTime: new Date().toISOString(),
                createdAt: new Date().toISOString(),
            });

            await updateDoc(doc(db, 'events', ev.id), {
                status: EVENT_STATES.LIVE,
                competitionId: compRef.id,
                updatedAt: new Date().toISOString(),
            });

            navigate(`/admin/playground`);
        } catch (err) { alert('Launch error: ' + err.message); }
    };

    // Duplicate Event
    const handleDuplicate = async (ev) => {
        try {
            const copyData = {
                title: `${ev.title} (Copy)`,
                description: ev.description || '',
                difficulty: ev.difficulty || 'Medium',
                eventDate: ev.eventDate || new Date().toISOString().slice(0, 10),
                eventTime: ev.eventTime || '10:00',
                duration: ev.duration || 60,
                prize: ev.prize || 0,
                entryFee: ev.entryFee || 0,
                maxParticipants: ev.maxParticipants || 0,
                currentParticipants: 0,
                status: EVENT_STATES.DRAFT,
                published: false,
                upiId: ev.upiId || '',
                qrCodeUrl: ev.qrCodeUrl || '',
                payeeName: ev.payeeName || '',
                whatsappPhone: ev.whatsappPhone || '',
                instituteId,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            await addDoc(collection(db, 'events'), copyData);
            setActionMsg('✓ Event duplicated as draft.');
            setTimeout(() => setActionMsg(''), 3000);
        } catch (err) { alert('Duplicate error: ' + err.message); }
    };

    // Verify Manual Payment
    const handleApprovePayment = async (enrollment) => {
        setVerifyingId(enrollment.id);
        try {
            await updateDoc(doc(db, 'event_enrollments', enrollment.id), {
                status: 'confirmed',
                paymentStatus: 'paid',
                verifiedAt: new Date().toISOString(),
                verifiedBy: userData?.name || 'Admin',
            });
            setActionMsg(`✓ Payment approved! ${enrollment.name} is now officially registered.`);
            setTimeout(() => setActionMsg(''), 4000);
        } catch (err) {
            console.error('Approval error:', err);
            alert('Approval error: ' + err.message);
        }
        setVerifyingId(null);
    };

    // Reject Manual Payment
    const handleRejectPayment = async (enrollment) => {
        const reason = window.prompt('Enter rejection reason (e.g. Screenshot unreadable, amount mismatch, invalid UTR):', 'Invalid transaction screenshot / UTR not received');
        if (reason === null) return;

        setVerifyingId(enrollment.id);
        try {
            await updateDoc(doc(db, 'event_enrollments', enrollment.id), {
                status: 'rejected',
                paymentStatus: 'rejected',
                rejectionReason: reason,
                rejectedAt: new Date().toISOString(),
                rejectedBy: userData?.name || 'Admin',
            });
            setActionMsg(`✕ Payment rejected for ${enrollment.name}.`);
            setTimeout(() => setActionMsg(''), 4000);
        } catch (err) {
            console.error('Rejection error:', err);
            alert('Rejection error: ' + err.message);
        }
        setVerifyingId(null);
    };

    const pendingVerifications = useMemo(() => {
        return enrollments.filter(e => e.paymentMethod === 'manual_upi' && (e.paymentStatus === 'pending_verification' || e.paymentStatus === 'pending'));
    }, [enrollments]);

    const filteredEvents = useMemo(() => {
        return events.filter(e => {
            if (statusFilter === 'all') return true;
            return e.status === statusFilter;
        });
    }, [events, statusFilter]);

    return (
        <div className="page-container fade-in" style={{ maxWidth: '1200px' }}>
            {/* Header */}
            <div className="page-header" style={{ marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                        <button onClick={() => navigate('/admin')} className="btn btn-secondary btn-sm" style={{ marginBottom: '8px' }}>
                            <FiArrowLeft /> Back to Admin
                        </button>
                        <h1 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <FiCalendar /> Event & Championship Manager
                        </h1>
                        <p className="page-subtitle">Create tournaments, set UPI payment & QR codes, manage registrations and verify manual payments</p>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={() => { setEditingEvent(null); setShowModal(true); }} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <FiPlus /> Create Event
                        </button>
                    </div>
                </div>
            </div>

            {/* Notification Banner */}
            {actionMsg && (
                <div style={{
                    padding: '12px 18px', background: 'rgba(16,185,129,0.15)', border: '1px solid var(--accent-success)',
                    color: 'var(--accent-success)', borderRadius: 'var(--radius-md)', marginBottom: '18px',
                    fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                    <FiCheck /> {actionMsg}
                </div>
            )}

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--bg-glass-border)', paddingBottom: '12px' }}>
                <button
                    onClick={() => setActiveTab('events')}
                    className={`btn ${activeTab === 'events' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                    <FiCalendar /> Events List ({events.length})
                </button>

                <button
                    onClick={() => setActiveTab('verifications')}
                    className={`btn ${activeTab === 'verifications' ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}
                >
                    <FiCreditCard /> Manual UPI Verifications
                    {pendingVerifications.length > 0 && (
                        <span style={{
                            padding: '2px 8px', borderRadius: 'var(--radius-full)', background: '#ef4444',
                            color: '#fff', fontSize: '11px', fontWeight: 800, marginLeft: '4px'
                        }}>
                            {pendingVerifications.length}
                        </span>
                    )}
                </button>
            </div>

            {/* ════════════════════ TAB 1: EVENTS LIST ════════════════════ */}
            {activeTab === 'events' && (
                <>
                    {/* Filter Bar */}
                    <div className="glass-card" style={{ marginBottom: '20px', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                                onClick={() => setStatusFilter('all')}
                                className={`btn btn-sm ${statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                            >
                                All ({events.length})
                            </button>
                            {Object.entries(EVENT_STATES).map(([k, v]) => {
                                const count = events.filter(e => e.status === v).length;
                                if (count === 0) return null;
                                return (
                                    <button
                                        key={k}
                                        onClick={() => setStatusFilter(v)}
                                        className={`btn btn-sm ${statusFilter === v ? 'btn-primary' : 'btn-secondary'}`}
                                    >
                                        {STATUS_CONFIG[v]?.label || v} ({count})
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Events Grid */}
                    {loading ? (
                        <div className="glass-card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                            Loading events...
                        </div>
                    ) : filteredEvents.length === 0 ? (
                        <div className="glass-card" style={{ textAlign: 'center', padding: '56px 20px' }}>
                            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🏆</div>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '20px', marginBottom: '8px' }}>
                                No Events Found
                            </h2>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '440px', margin: '0 auto 24px' }}>
                                Create tournament competitions to engage students with prizes, leaderboards, and certifications.
                            </p>
                            <button onClick={() => { setEditingEvent(null); setShowModal(true); }} className="btn btn-primary">
                                <FiPlus /> Create Event
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
                            {filteredEvents.map(ev => {
                                const isDraft = ev.status === EVENT_STATES.DRAFT || !ev.status;
                                const isLive = ev.status === EVENT_STATES.LIVE;
                                const isCompleted = ev.status === EVENT_STATES.COMPLETED;

                                return (
                                    <div key={ev.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '18px', margin: 0 }}>
                                                    {ev.title}
                                                </h3>
                                                <StatusBadge status={ev.status} />
                                            </div>

                                            {ev.description && (
                                                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px', lineHeight: 1.5 }}>
                                                    {ev.description}
                                                </p>
                                            )}

                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px', marginBottom: '16px', color: 'var(--text-secondary)' }}>
                                                <div>📅 {ev.eventDate || 'TBD'} {ev.eventTime}</div>
                                                <div>⏱️ {Math.round((ev.duration || 60) / 60)} min duration</div>
                                                <div>💰 Prize: <strong style={{ color: 'var(--accent-success)' }}>{ev.prize ? `₹${ev.prize}` : 'Medal/Cert'}</strong></div>
                                                <div>🎟️ Entry: <strong style={{ color: ev.entryFee ? 'var(--accent-warning)' : 'var(--text-primary)' }}>{ev.entryFee ? `₹${ev.entryFee}` : 'Free'}</strong></div>
                                                {ev.upiId && <div>💳 UPI: <strong style={{ color: 'var(--accent-primary)' }}>{ev.upiId}</strong></div>}
                                                {ev.whatsappPhone && <div>📱 WA: <strong>{ev.whatsappPhone}</strong></div>}
                                            </div>
                                        </div>

                                        <div style={{ borderTop: '1px solid var(--bg-glass-border)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                            {/* Transition Actions */}
                                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                                {isDraft && (
                                                    <button onClick={() => handleTransitionState(ev, EVENT_STATES.REGISTRATION_OPEN)} className="btn btn-sm btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                                                        <FiCheckCircle /> Open Reg
                                                    </button>
                                                )}
                                                {ev.status === EVENT_STATES.REGISTRATION_OPEN && (
                                                    <button onClick={() => handleTransitionState(ev, EVENT_STATES.REGISTRATION_CLOSED)} className="btn btn-sm btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
                                                        Close Reg
                                                    </button>
                                                )}
                                                {!isLive && !isCompleted && (
                                                    <button onClick={() => handleLaunchLiveCompetition(ev)} className="btn btn-sm btn-danger" style={{ flex: 1, justifyContent: 'center' }}>
                                                        <FiPlay /> Launch LIVE
                                                    </button>
                                                )}
                                            </div>

                                            {/* Edit / Duplicate / Delete Buttons */}
                                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                                                <button onClick={() => handleDuplicate(ev)} className="btn btn-sm btn-secondary" title="Duplicate Event">
                                                    <FiCopy size={13} /> Duplicate
                                                </button>
                                                <button onClick={() => { setEditingEvent(ev); setShowModal(true); }} className="btn btn-sm btn-secondary" title="Edit Event">
                                                    <FiEdit2 size={13} /> Edit
                                                </button>
                                                <button onClick={() => handleDelete(ev.id)} className="btn btn-sm btn-danger" title="Delete Event">
                                                    <FiTrash2 size={13} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}

            {/* ════════════════════ TAB 2: MANUAL UPI VERIFICATIONS ════════════════════ */}
            {activeTab === 'verifications' && (
                <div className="glass-card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--bg-glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '18px', margin: 0 }}>
                                💳 Manual UPI Payment Submissions
                            </h2>
                            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '4px 0 0 0' }}>
                                Verify payment screenshots and UTR reference numbers submitted by students to confirm registrations.
                            </p>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent-warning)' }}>
                            Pending: {pendingVerifications.length}
                        </span>
                    </div>

                    {enrollments.length === 0 ? (
                        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
                            No registration payment submissions recorded yet.
                        </div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Event</th>
                                        <th>Fee</th>
                                        <th>UTR / Txn ID</th>
                                        <th>Screenshot</th>
                                        <th>Status</th>
                                        <th>Date</th>
                                        <th style={{ textAlign: 'right' }}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {enrollments.map(enr => {
                                        const isPending = enr.paymentStatus === 'pending_verification' || enr.paymentStatus === 'pending';
                                        const isPaid = enr.paymentStatus === 'paid';

                                        return (
                                            <tr key={enr.id}>
                                                <td>
                                                    <div style={{ fontWeight: 700 }}>{enr.name}</div>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>📞 {enr.phone || 'No phone'}</div>
                                                </td>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>{enr.eventTitle}</div>
                                                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{enr.eventId}</div>
                                                </td>
                                                <td style={{ fontWeight: 700, color: 'var(--accent-success)' }}>
                                                    ₹{enr.amount || enr.entryFee || 0}
                                                </td>
                                                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                                                    {enr.utrNumber || enr.transactionId || '—'}
                                                </td>
                                                <td>
                                                    {enr.screenshotUrl ? (
                                                        <button
                                                            onClick={() => setPreviewScreenshot(enr.screenshotUrl)}
                                                            className="btn btn-sm btn-secondary"
                                                            style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px' }}
                                                        >
                                                            <FiImage /> View Proof
                                                        </button>
                                                    ) : (
                                                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No image</span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span style={{
                                                        padding: '3px 8px', borderRadius: 'var(--radius-full)', fontSize: '11px', fontWeight: 800,
                                                        background: isPaid ? 'rgba(16,185,129,0.15)' : isPending ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                                                        color: isPaid ? '#10b981' : isPending ? '#f59e0b' : '#ef4444',
                                                    }}>
                                                        {isPaid ? '✓ Verified' : isPending ? '⏳ Pending' : '✕ Rejected'}
                                                    </span>
                                                </td>
                                                <td style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                                    {enr.createdAt ? new Date(enr.createdAt).toLocaleDateString() : '—'}
                                                </td>
                                                <td style={{ textAlign: 'right' }}>
                                                    {isPending ? (
                                                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                                                            <button
                                                                onClick={() => handleApprovePayment(enr)}
                                                                disabled={verifyingId === enr.id}
                                                                className="btn btn-sm btn-primary"
                                                                title="Verify & Approve"
                                                            >
                                                                <FiCheck /> Approve
                                                            </button>
                                                            <button
                                                                onClick={() => handleRejectPayment(enr)}
                                                                disabled={verifyingId === enr.id}
                                                                className="btn btn-sm btn-danger"
                                                                title="Reject"
                                                            >
                                                                <FiX /> Reject
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Completed</span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* ════════════════════ MODALS ════════════════════ */}
            {showModal && (
                <EventModal
                    event={editingEvent}
                    onSave={handleSave}
                    onClose={() => { setShowModal(false); setEditingEvent(null); }}
                    saving={saving}
                />
            )}

            {/* Screenshot Preview Fullscreen Modal */}
            {previewScreenshot && (
                <div className="modal-overlay" onClick={() => setPreviewScreenshot(null)}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{
                        maxWidth: '560px', width: '100%', textAlign: 'center',
                        background: 'var(--bg-glass)', backdropFilter: 'blur(24px)',
                        border: '1px solid var(--bg-glass-border)', borderRadius: '20px',
                        padding: '24px',
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 800 }}>
                                📸 Payment Screenshot Proof
                            </h3>
                            <button onClick={() => setPreviewScreenshot(null)} className="btn-icon"><FiX size={18} /></button>
                        </div>
                        <img
                            src={previewScreenshot}
                            alt="Payment Proof"
                            style={{ maxWidth: '100%', maxHeight: '65vh', objectFit: 'contain', borderRadius: '12px', border: '1px solid var(--bg-glass-border)' }}
                        />
                        <div style={{ marginTop: '16px' }}>
                            <button onClick={() => setPreviewScreenshot(null)} className="btn btn-primary" style={{ width: '100%' }}>
                                Close Preview
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
