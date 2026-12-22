import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useStudentAuth } from '../context/StudentAuthContext';
import { useTheme } from '../context/ThemeContext';
import { FiHome, FiAward, FiBarChart2, FiLogOut, FiSettings, FiType, FiRadio, FiSun, FiMoon, FiLogIn, FiMenu, FiX, FiUsers, FiPlay, FiUserPlus, FiPackage, FiClipboard, FiClock, FiActivity, FiCalendar, FiUser, FiFileText, FiShield, FiZap } from 'react-icons/fi';

export default function Navbar() {
    const { user, isAdmin, logout } = useAuth();
    const { student } = useStudentAuth();
    const { isDark, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        setSidebarOpen(false);
        navigate('/');
    };

    const closeSidebar = () => setSidebarOpen(false);

    const links = [
        { to: '/', icon: <FiHome size={15} />, label: 'Home', end: true },
        { to: '/practice', icon: <FiType size={15} />, label: 'Practice' },
        { to: '/playground', icon: <FiPlay size={15} />, label: 'Playground' },
        { to: '/live', icon: <FiRadio size={15} />, label: 'Live' },
        { to: '/leaderboard', icon: <FiAward size={15} />, label: 'Rankings' },
        { to: '/compare', icon: <FiBarChart2 size={15} />, label: 'Compare' },
        { to: '/winners', icon: <FiAward size={15} />, label: 'Winners' },
        { to: '/events', icon: <FiCalendar size={15} />, label: 'Events' },
        { to: '/enroll', icon: <FiUserPlus size={15} />, label: 'Enroll Now' },
    ];

    const adminLinks = [
        { to: '/admin', icon: <FiSettings size={18} />, label: 'Dashboard' },
        { to: '/admin/students', icon: <FiUsers size={18} />, label: 'Students' },
        { to: '/admin/batches', icon: <FiPackage size={18} />, label: 'Batches' },
        { to: '/admin/playground', icon: <FiPlay size={18} />, label: 'Playground Control' },
        { to: '/live/dashboard', icon: <FiActivity size={18} />, label: 'Live Dashboard' },
        { to: '/admin/events', icon: <FiCalendar size={18} />, label: 'Event Manager' },
        { to: '/admin/winners', icon: <FiAward size={18} />, label: 'Winner Manager' },
        { to: '/admin/enrollments', icon: <FiClipboard size={18} />, label: 'Enrollments' },
        { to: '/admin/analytics', icon: <FiBarChart2 size={18} />, label: 'Analytics' },
        { to: '/admin/competition-reports', icon: <FiFileText size={18} />, label: 'Reports' },
        { to: '/admin/finance', icon: <FiAward size={18} />, label: 'Finance' },
        { to: '/admin/audit-logs', icon: <FiShield size={18} />, label: 'Audit Logs' },
        { to: '/admin/session-history', icon: <FiActivity size={18} />, label: 'Sessions' },
        { to: '/admin/profile', icon: <FiUser size={18} />, label: 'Profile' },
    ];
    const adminMode = user && isAdmin();

    return (
        <>
            <nav className="navbar">
                <NavLink to="/" className="navbar-brand" onClick={closeSidebar}>
                    <span style={{
                        width: '30px', height: '30px', borderRadius: '8px',
                        background: 'var(--accent-primary)', color: '#fff',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <FiZap size={16} />
                    </span>
                    <span className="navbar-logo">Z Typers</span>
                </NavLink>

                {/* Desktop Links */}
                <div className="navbar-links navbar-desktop">
                    {links.filter(l => !(l.to === '/enroll' && adminMode)).map(l => (
                        <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                            style={l.to === '/enroll' ? { background: 'var(--accent-primary)', color: '#fff', borderRadius: '8px', padding: '0 14px', marginLeft: '4px', fontWeight: 500, fontSize: '13px', height: '36px' } : undefined}>
                            {l.icon}
                            <span className="nav-text">{l.label}</span>
                        </NavLink>
                    ))}

                    {student && (
                        <NavLink to="/student/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                            style={{ background: 'rgba(37,99,235,0.1)', color: 'var(--accent-primary)', borderRadius: 'var(--radius-full)', padding: '6px 14px', fontWeight: 500, fontSize: '12px' }}>
                            <FiUser size={15} />
                            <span className="nav-text">Portal ({student.name?.split(' ')[0]})</span>
                        </NavLink>
                    )}

                    {user && isAdmin() && (
                        <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                            style={{ borderLeft: '1px solid var(--bg-glass-border)', borderRadius: '0 8px 8px 0', marginLeft: '6px', paddingLeft: '14px' }}>
                            <FiSettings size={15} />
                            <span className="nav-text">Admin</span>
                        </NavLink>
                    )}

                    <button onClick={toggleTheme} className="theme-toggle" title={isDark ? 'Light Mode' : 'Dark Mode'}>
                        {isDark ? <FiSun size={17} /> : <FiMoon size={17} />}
                    </button>

                    {user ? (
                        <button onClick={handleLogout} className="nav-link" style={{ border: 'none', cursor: 'pointer' }}>
                            <FiLogOut size={17} />
                        </button>
                    ) : (
                        <NavLink to="/login" className="nav-link" title="Admin Login">
                            <FiLogIn size={17} />
                        </NavLink>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <div className="navbar-mobile">
                    <button onClick={toggleTheme} className="theme-toggle">
                        {isDark ? <FiSun size={17} /> : <FiMoon size={17} />}
                    </button>
                    <button onClick={() => setSidebarOpen(true)} className="btn-icon" style={{ border: 'none' }}>
                        <FiMenu size={22} />
                    </button>
                </div>
            </nav>

            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div className="sidebar-overlay" onClick={closeSidebar} />
            )}

            {/* Mobile Sidebar */}
            <div className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{
                            width: '28px', height: '28px', borderRadius: '8px',
                            background: 'var(--accent-primary)', color: '#fff',
                            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                            <FiZap size={15} />
                        </span>
                        <span className="navbar-logo">Z Typers</span>
                    </div>
                    <button onClick={closeSidebar} className="btn-icon" style={{ border: 'none' }}>
                        <FiX size={22} />
                    </button>
                </div>

                <div className="sidebar-content">
                    {links.filter(l => !(l.to === '/enroll' && adminMode)).map(l => (
                        <NavLink key={l.to} to={l.to} end={l.end} onClick={closeSidebar}
                            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                            style={l.to === '/enroll' ? { background: 'var(--accent-primary)', color: '#fff', borderRadius: 'var(--radius-md)', fontWeight: 500 } : undefined}>
                            {l.icon}
                            <span>{l.label}</span>
                        </NavLink>
                    ))}

                    {user && isAdmin() && (
                        <>
                            <div className="sidebar-divider" />
                            <div className="sidebar-section-title">Admin Panel</div>
                            {adminLinks.map(l => (
                                <NavLink key={l.to} to={l.to} onClick={closeSidebar}
                                    className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                                    {l.icon}
                                    <span>{l.label}</span>
                                </NavLink>
                            ))}
                        </>
                    )}

                    <div className="sidebar-divider" />
                    <NavLink to="/about" onClick={closeSidebar}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <FiUsers size={18} />
                        <span>About Developer</span>
                    </NavLink>
                    <div className="sidebar-divider" />

                    {user ? (
                        <button onClick={handleLogout} className="sidebar-link" style={{ border: 'none', background: 'none', width: '100%', cursor: 'pointer' }}>
                            <FiLogOut size={18} />
                            <span>Logout</span>
                        </button>
                    ) : (
                        <NavLink to="/login" onClick={closeSidebar} className="sidebar-link">
                            <FiLogIn size={18} />
                            <span>Admin Login</span>
                        </NavLink>
                    )}
                </div>
            </div>
        </>
    );
}
