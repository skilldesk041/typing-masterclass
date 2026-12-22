import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { FiEye, FiEyeOff, FiLogIn, FiAlertCircle, FiCheckCircle, FiZap } from 'react-icons/fi';
import Seo from '../components/Seo';

const HERO_IMAGE = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1400&q=85';

const TESTIMONIALS = [
    {
        name: 'Aman Verma',
        handle: '@apex_institute',
        text: 'Running live typing rounds for 100+ students feels effortless now with instant rankings.',
        initials: 'AV',
    },
    {
        name: 'Priya Singh',
        handle: '@speedacademy',
        text: 'Clean reports, Razorpay checkout, and zero lag even on marathon exam passages.',
        initials: 'PS',
    },
];

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState('');
    const [infoMsg, setInfoMsg] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setInfoMsg('');
        setLoading(true);
        try {
            const user = await login(email.trim(), password);
            if (user) {
                navigate('/admin');
            }
        } catch (err) {
            console.error('Login error:', err);
            if (err.code === 'auth/user-not-found') {
                setError('No admin account found with this email.');
            } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                setError('Incorrect email or password. Please try again.');
            } else if (err.code === 'auth/invalid-email') {
                setError('Please enter a valid email address.');
            } else if (err.code === 'auth/too-many-requests') {
                setError('Too many failed attempts. Please try again in a few minutes.');
            } else {
                setError(err.message || 'Login failed. Please check your credentials.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError('');
        setInfoMsg('');
        if (!email.trim()) {
            setError('Enter your admin email address first, then click Reset password.');
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email.trim());
            setInfoMsg('Password reset link sent to your email.');
        } catch (err) {
            setError(err.message || 'Could not send reset email.');
        }
    };

    return (
        <div style={{
            minHeight: 'calc(100vh - 61px)',
            width: '100%',
            display: 'flex',
            background: 'var(--bg-primary)',
            color: 'var(--text-primary)',
        }} className="admin-login-shell">
            <Seo
                title="Admin Sign In | Z Typers"
                description="Sign in to manage Z Typers competitions, students, payments, and live arenas."
            />

            {/* Left Column: Sign-In Form */}
            <section style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '36px 24px',
            }}>
                <div style={{ width: '100%', maxWidth: '420px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Brand Badge */}
                    <div className="signin-animate" style={{ animationDelay: '0.05s', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                            width: '32px', height: '32px', borderRadius: '8px',
                            background: 'var(--accent-primary)', color: '#fff',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <FiZap size={16} />
                        </span>
                        <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>Z Typers Admin Console</span>
                    </div>

                    <div className="signin-animate" style={{ animationDelay: '0.1s' }}>
                        <h1 style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: 'clamp(30px, 4vw, 40px)',
                            fontWeight: 600,
                            lineHeight: 1.12,
                            letterSpacing: '-0.03em',
                            color: 'var(--text-primary)',
                            margin: 0,
                        }}>
                            Welcome back
                        </h1>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '8px', fontSize: '14.5px', lineHeight: 1.55 }}>
                            Sign in to manage competitions, students, payments, and live leaderboards.
                        </p>
                    </div>

                    {error && (
                        <div style={{
                            display: 'flex', alignItems: 'flex-start', gap: '8px',
                            padding: '12px 14px', borderRadius: '12px',
                            background: 'rgba(220,38,38,0.08)', border: '1px solid rgba(220,38,38,0.28)',
                            color: 'var(--accent-danger)', fontSize: '13px', fontWeight: 500,
                        }}>
                            <FiAlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
                            <span>{error}</span>
                        </div>
                    )}

                    {infoMsg && (
                        <div style={{
                            display: 'flex', alignItems: 'flex-start', gap: '8px',
                            padding: '12px 14px', borderRadius: '12px',
                            background: 'rgba(5,150,105,0.08)', border: '1px solid rgba(5,150,105,0.28)',
                            color: 'var(--accent-success)', fontSize: '13px', fontWeight: 500,
                        }}>
                            <FiCheckCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
                            <span>{infoMsg}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div className="signin-animate" style={{ animationDelay: '0.18s' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '7px' }}>
                                Email Address
                            </label>
                            <div style={{
                                borderRadius: '12px',
                                border: '1px solid var(--bg-glass-border)',
                                background: 'var(--bg-secondary)',
                                transition: 'border-color 0.15s ease',
                            }}>
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="admin@institute.com"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                    autoComplete="email"
                                    style={{
                                        width: '100%',
                                        height: '46px',
                                        padding: '0 16px',
                                        background: 'transparent',
                                        border: 'none',
                                        outline: 'none',
                                        fontSize: '14px',
                                        color: 'var(--text-primary)',
                                        boxSizing: 'border-box',
                                    }}
                                />
                            </div>
                        </div>

                        <div className="signin-animate" style={{ animationDelay: '0.24s' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '7px' }}>
                                Password
                            </label>
                            <div style={{
                                position: 'relative',
                                borderRadius: '12px',
                                border: '1px solid var(--bg-glass-border)',
                                background: 'var(--bg-secondary)',
                            }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="password"
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                    autoComplete="current-password"
                                    style={{
                                        width: '100%',
                                        height: '46px',
                                        padding: '0 46px 0 16px',
                                        background: 'transparent',
                                        border: 'none',
                                        outline: 'none',
                                        fontSize: '14px',
                                        color: 'var(--text-primary)',
                                        boxSizing: 'border-box',
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(v => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--text-muted)',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        padding: '4px',
                                    }}
                                >
                                    {showPassword ? <FiEyeOff size={17} /> : <FiEye size={17} />}
                                </button>
                            </div>
                        </div>

                        <div className="signin-animate" style={{
                            animationDelay: '0.3s',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: '13px',
                        }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={e => setRememberMe(e.target.checked)}
                                    style={{ width: '15px', height: '15px', accentColor: 'var(--accent-primary)', cursor: 'pointer' }}
                                />
                                Keep me signed in
                            </label>
                            <button
                                type="button"
                                onClick={handleResetPassword}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    padding: 0,
                                    color: 'var(--accent-primary)',
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                }}
                            >
                                Reset password
                            </button>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn btn-primary signin-animate"
                            style={{
                                animationDelay: '0.36s',
                                width: '100%',
                                height: '48px',
                                borderRadius: '12px',
                                fontSize: '14.5px',
                                fontWeight: 500,
                                marginTop: '4px',
                            }}
                        >
                            {loading ? 'Signing in...' : <><FiLogIn size={16} /> Sign In</>}
                        </button>
                    </form>

                    <div className="signin-animate" style={{
                        animationDelay: '0.42s',
                        textAlign: 'center',
                        fontSize: '13px',
                        color: 'var(--text-muted)',
                        paddingTop: '8px',
                        borderTop: '1px solid var(--bg-glass-border)',
                    }}>
                        Are you a student?{' '}
                        <Link to="/playground" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>
                            Go to Student Playground
                        </Link>
                    </div>
                </div>
            </section>

            {/* Right Column: Hero Visual + Floating Testimonial Cards */}
            <section className="admin-login-hero" style={{ flex: 1, position: 'relative', padding: '16px' }}>
                <div
                    className="signin-hero-animate"
                    style={{
                        position: 'absolute',
                        inset: '16px',
                        borderRadius: '20px',
                        overflow: 'hidden',
                        backgroundImage: `linear-gradient(to top, rgba(15, 23, 42, 0.82) 0%, rgba(15, 23, 42, 0.25) 55%, rgba(15, 23, 42, 0.1) 100%), url("${HERO_IMAGE}")`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        display: 'flex',
                        alignItems: 'flex-end',
                        padding: '28px',
                    }}
                >
                    <div style={{ display: 'flex', gap: '14px', width: '100%', flexWrap: 'wrap' }}>
                        {TESTIMONIALS.map((t, i) => (
                            <div
                                key={t.handle}
                                className="signin-testimonial-animate"
                                style={{
                                    animationDelay: `${0.45 + i * 0.15}s`,
                                    flex: '1 1 220px',
                                    display: 'flex',
                                    alignItems: 'flex-start',
                                    gap: '12px',
                                    padding: '16px',
                                    borderRadius: '14px',
                                    background: 'rgba(15, 23, 42, 0.65)',
                                    backdropFilter: 'blur(12px)',
                                    border: '1px solid rgba(255, 255, 255, 0.14)',
                                    color: '#f8fafc',
                                }}
                            >
                                <div style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    flexShrink: 0,
                                    background: 'var(--accent-primary)',
                                    color: '#fff',
                                    fontSize: '12.5px',
                                    fontWeight: 600,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    {t.initials}
                                </div>
                                <div style={{ fontSize: '12.5px', lineHeight: 1.45 }}>
                                    <div style={{ fontWeight: 600, color: '#ffffff' }}>{t.name}</div>
                                    <div style={{ fontSize: '11.5px', color: 'rgba(248, 250, 252, 0.65)', marginBottom: '4px' }}>{t.handle}</div>
                                    <div style={{ color: 'rgba(248, 250, 252, 0.88)' }}>{t.text}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <style>{`
                @media (max-width: 900px) {
                    .admin-login-hero { display: none !important; }
                }
            `}</style>
        </div>
    );
}
