import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAdminDashboardData } from '../../hooks/useAdminDashboardData';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import './admin.css';

const STORAGE_KEY = 'ztypers-admin-sidebar-collapsed';

export default function AdminLayout({ children }) {
  const { userData } = useAuth();
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile drawer on Escape & lock background scroll while open
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  // Lightweight shared data for Topbar global search, live status dot & real alerts
  const {
    students,
    batches,
    competitions,
    events,
    metrics,
  } = useAdminDashboardData(userData?.instituteId, { includeHeavyData: false });

  const toggleCollapse = () => {
    setCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage quota or privacy mode errors
      }
      return next;
    });
  };

  // Build real notifications only from actual live records
  const notifications = [
    ...metrics.activeCompetitions.slice(0, 3).map(c => ({
      id: `live_${c.id}`,
      kind: 'live',
      title: `Live: ${c.title || 'Active Match'}`,
      desc: 'Competition currently running',
      to: `/admin/manage/${c.id}`,
      bg: 'rgba(22,163,74,0.12)',
      color: 'var(--adm-success)',
    })),
    ...(metrics.playgroundLive ? [{
      id: 'live_playground',
      kind: 'live',
      title: 'Playground Round Active',
      desc: 'Live practice round in progress',
      to: '/admin/playground',
      bg: 'rgba(22,163,74,0.12)',
      color: 'var(--adm-success)',
    }] : []),
    ...metrics.pendingEnrollments.slice(0, 4).map(en => ({
      id: `enr_${en.id}`,
      kind: 'enrollment',
      title: `Pending: ${en.name || 'Enrollment Request'}`,
      desc: en.batch ? `Requested ${en.batch}` : 'Awaiting admin review',
      to: '/admin/enrollments',
      bg: 'rgba(217,119,6,0.12)',
      color: 'var(--adm-warning)',
    })),
  ];

  const hasLiveMatch = metrics.liveActiveCount > 0;

  return (
    <div className={`adm-shell ${collapsed ? 'collapsed' : ''}`}>
      <div
        className={`adm-mobile-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <AdminSidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        hasLiveMatch={hasLiveMatch}
      />

      <div className="adm-main">
        <AdminTopbar
          onOpenMobile={() => setMobileOpen(true)}
          students={students}
          batches={batches}
          competitions={competitions}
          events={events}
          notifications={notifications}
          hasLiveMatch={hasLiveMatch}
        />

        <main className="adm-content">
          {children}
        </main>
      </div>
    </div>
  );
}
