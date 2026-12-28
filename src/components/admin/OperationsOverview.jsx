import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiCalendar,
  FiClipboard,
  FiLayers,
  FiPlay,
  FiUsers,
} from 'react-icons/fi';
import { DashboardSkeleton } from './DashboardStates';

export default function OperationsOverview({ metrics, loading = false }) {
  const rows = [
    { label: 'Students', count: metrics.studentCount, to: '/admin/students', icon: FiUsers, color: '#2563eb' },
    { label: 'Batches', count: metrics.batchCount, to: '/admin/batches', icon: FiLayers, color: '#7c3aed' },
    { label: 'Enrollments', count: metrics.enrollmentCount, to: '/admin/enrollments', icon: FiClipboard, color: '#0891b2' },
    { label: 'Events', count: metrics.scheduledEventCount, to: '/admin/events', icon: FiCalendar, color: '#4f46e5' },
    { label: 'Playground Sessions', count: metrics.playgroundSessionCount, to: '/admin/playground', icon: FiPlay, color: '#16a34a' },
  ];

  return (
    <section className="adm-card" aria-label="Operations Overview">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">
            <FiLayers size={16} style={{ color: 'var(--adm-primary)' }} />
            Operations
          </h2>
        </div>
        <Link to="/admin/students" className="adm-card-link">
          Manage <FiArrowRight size={12} />
        </Link>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[1, 2, 3, 4, 5].map(i => <DashboardSkeleton key={i} height={36} />)}
        </div>
      ) : (
        <div className="adm-ops-list">
          {rows.map(row => {
            const Icon = row.icon;
            return (
              <Link key={row.label} to={row.to} className="adm-ops-row">
                <span className="adm-ops-left">
                  <Icon size={15} style={{ color: row.color }} />
                  {row.label}
                </span>
                <span className="adm-ops-badge">{row.count}</span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
