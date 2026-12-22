import { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { FiUser, FiMail, FiPhone, FiSend, FiCheckCircle, FiZap, FiTarget } from 'react-icons/fi';

export default function Enroll() {
    const [form, setForm] = useState({
        name: '', email: '', phone: '', age: '', city: '',
        currentSpeed: '', preferredLevel: 'beginner',
        experience: '', goal: '',
    });
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            await addDoc(collection(db, 'enrollments'), {
                ...form,
                age: parseInt(form.age) || 0,
                currentSpeed: parseInt(form.currentSpeed) || 0,
                status: 'new',
                createdAt: new Date().toISOString(),
            });
            setSubmitted(true);
        } catch (err) {
            setError('Error submitting form: ' + err.message);
        }
        setSubmitting(false);
    };

    if (submitted) {
        return (
            <div style={{ minHeight: 'calc(100vh - 64px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
                <div style={{
                    maxWidth: '480px', width: '100%', padding: '36px 28px', textAlign: 'center',
                    background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                    borderRadius: '16px', boxShadow: 'var(--shadow-sm)',
                }}>
                    <div style={{
                        width: '52px', height: '52px', borderRadius: '50%', margin: '0 auto 16px',
                        background: 'rgba(5,150,105,0.12)', color: 'var(--accent-success)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <FiCheckCircle size={26} />
                    </div>
                    <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 600, marginBottom: '10px', color: 'var(--text-primary)' }}>
                        Enrollment Received
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: 1.6, marginBottom: '20px' }}>
                        Thank you <strong style={{ color: 'var(--text-primary)' }}>{form.name}</strong>. Your details have been submitted.
                        The admin will review your application and share your Student ID and Password soon.
                    </p>
                    <a href="/events" className="btn btn-primary" style={{ justifyContent: 'center', width: '100%' }}>
                        Browse Upcoming Events
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container fade-in" style={{ padding: '36px 20px 64px' }}>
            <div style={{ maxWidth: '620px', margin: '0 auto' }}>
                <div style={{ marginBottom: '24px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent-primary)', marginBottom: '6px' }}>
                        Student Admission
                    </div>
                    <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 4vw, 32px)', fontWeight: 600, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.02em' }}>
                        Enroll Now
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '6px', fontSize: '14.5px', lineHeight: 1.55 }}>
                        Submit your details below to join a typing batch or compete in academy events.
                    </p>
                </div>

                {error && (
                    <div style={{
                        padding: '12px 14px', borderRadius: '10px', marginBottom: '16px',
                        background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.28)',
                        color: 'var(--accent-danger)', fontSize: '13px', fontWeight: 600,
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} style={{
                    padding: '28px 24px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--bg-glass-border)',
                    borderRadius: '16px',
                    boxShadow: 'var(--shadow-sm)',
                }}>
                    <div className="form-group">
                        <label className="input-label"><FiUser style={{ marginRight: '6px' }} /> Full Name *</label>
                        <input type="text" className="input" placeholder="e.g., Rahul Sharma" required
                            value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                        <div className="form-group">
                            <label className="input-label"><FiMail style={{ marginRight: '6px' }} /> Email</label>
                            <input type="email" className="input" placeholder="email@example.com"
                                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label className="input-label"><FiPhone style={{ marginRight: '6px' }} /> Phone *</label>
                            <input type="tel" className="input" placeholder="9876543210" required
                                value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                        <div className="form-group">
                            <label className="input-label">Age *</label>
                            <input type="number" className="input" placeholder="e.g., 14" required min="5" max="60"
                                value={form.age} onChange={e => setForm({ ...form, age: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label className="input-label">City</label>
                            <input type="text" className="input" placeholder="e.g., Mumbai"
                                value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} />
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
                        <div className="form-group">
                            <label className="input-label"><FiZap style={{ marginRight: '6px' }} /> Current Typing Speed (WPM)</label>
                            <input type="number" className="input" placeholder="e.g., 30"
                                value={form.currentSpeed} onChange={e => setForm({ ...form, currentSpeed: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label className="input-label"><FiTarget style={{ marginRight: '6px' }} /> Preferred Level *</label>
                            <select className="input" required value={form.preferredLevel}
                                onChange={e => setForm({ ...form, preferredLevel: e.target.value })}>
                                <option value="beginner">Beginner (0-20 WPM)</option>
                                <option value="intermediate">Intermediate (20-40 WPM)</option>
                                <option value="advanced">Advanced (40+ WPM)</option>
                            </select>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="input-label">Typing Experience</label>
                        <select className="input" value={form.experience}
                            onChange={e => setForm({ ...form, experience: e.target.value })}>
                            <option value="">Select...</option>
                            <option value="none">No experience</option>
                            <option value="basic">Basic (can type slowly)</option>
                            <option value="moderate">Moderate (comfortable typing)</option>
                            <option value="expert">Expert (touch typing)</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label className="input-label">Your Goal</label>
                        <textarea className="input" placeholder="Why do you want to join? What is your goal?"
                            rows={3} value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value })} />
                    </div>

                    <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}
                        style={{ width: '100%', marginTop: '8px', fontSize: '16px' }}>
                        {submitting ? 'Submitting...' : <><FiSend /> Submit Enrollment</>}
                    </button>
                </form>
            </div>
        </div>
    );
}
