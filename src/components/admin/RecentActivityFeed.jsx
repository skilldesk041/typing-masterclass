import { Link } from 'react-router-dom';
import {
  FiActivity,
  FiAward,
  FiCalendar,
  FiCheckCircle,
  FiLayers,
  FiSettings,
  FiShield,
  FiUserPlus,
} from 'react-icons/fi';
import { DashboardSkeleton, EmptyState } from './DashboardStates';

function formatRelative(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (!Number.isFinite(d.getTime())) return '';
  const diffSec = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getActivityVisual(type = '') {
  const t = type.toLowerCase();
  if (t.includes('student')) {
    return { icon: FiUserPlus, color: '#16a34a', bg: 'rgba(22,163,74,0.12)' };
  }
  if (t.includes('batch')) {
    return { icon: FiLayers, color: '#7c3aed', bg: 'rgba(124,58,237,0.12)' };
  }
  if (t.includes('event')) {
    return { icon: FiCalendar, color: '#4f46e5', bg: 'rgba(79,70,229,0.12)' };
  }
  if (t.includes('competition') || t.includes('winner') || t.includes('result')) {
    return { icon: FiAward, color: '#d97706', bg: 'rgba(217,119,6,0.12)' };
  }
  if (t.includes('enrollment')) {
    return { icon: FiCheckCircle, color: '#0891b2', bg: 'rgba(8,145,178,0.12)' };
  }
  if (t.includes('security') || t.includes('anti_cheat') || t.includes('disqual')) {
    return { icon: FiShield, color: '#dc2626', bg: 'rgba(220,38,38,0.12)' };
  }
  return { icon: FiSettings, color: '#2563eb', bg: 'rgba(37,99,235,0.12)' };
}

export default function RecentActivityFeed({ items = [], loading = false }) {
  return (
    <section className="adm-card" aria-label="Recent Activity">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">
            <FiActivity size={16} style={{ color: 'var(--adm-primary)' }} />
            Recent Activity
          </h2>
          <div className="adm-card-sub">Latest real platform events</div>
        </div>

        <Link to="/admin/audit-logs" className="adm-card-link">View All</Link>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[1, 2, 3, 4].map(i => (
            <DashboardSkeleton key={i} height={44} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<FiActivity size={18} />}
          title="No recent activity"
          message="Actions like student enrollment, batch creation, and matches will appear here."
        />
      ) : (
        <div className="adm-activity-list">
          {items.slice(0, 5).map(item => {
            const vis = getActivityVisual(item.type);
            const Icon = vis.icon;
            const exactTitle = item.timestamp ? new Date(item.timestamp).toLocaleString('en-IN') : undefined;
            return (
              <Link key={item.id} to={item.to || '/admin/audit-logs'} className="adm-activity-item">
                <span className="adm-activity-icon" style={{ background: vis.bg, color: vis.color }}>
                  <Icon size={15} />
                </span>
                <div className="adm-activity-body">
                  <div className="adm-activity-title">{item.title}</div>
                  <div className="adm-activity-desc" title={item.description}>
                    {item.description}
                  </div>
                </div>
                <span className="adm-activity-time" title={exactTitle}>
                  {formatRelative(item.timestamp)}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
