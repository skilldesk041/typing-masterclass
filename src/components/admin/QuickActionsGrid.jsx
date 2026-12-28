import { Link } from 'react-router-dom';
import {
  FiAward,
  FiBarChart2,
  FiCalendar,
  FiLayers,
  FiRadio,
  FiSettings,
  FiUpload,
  FiUserPlus,
  FiZap,
} from 'react-icons/fi';

export default function QuickActionsGrid({ onAddStudent, onCreateBatch }) {
  const actions = [
    {
      id: 'add-student',
      label: 'Add Student',
      icon: FiUserPlus,
      color: '#2563eb',
      bg: 'rgba(37, 99, 235, 0.08)',
      onClick: onAddStudent,
    },
    {
      id: 'create-batch',
      label: 'Create Batch',
      icon: FiLayers,
      color: '#7c3aed',
      bg: 'rgba(124, 58, 237, 0.08)',
      onClick: onCreateBatch,
    },
    {
      id: 'new-comp',
      label: 'New Competition',
      icon: FiAward,
      color: '#d97706',
      bg: 'rgba(217, 119, 6, 0.09)',
      to: '/admin/create',
    },
    {
      id: 'schedule-event',
      label: 'Schedule Event',
      icon: FiCalendar,
      color: '#4f46e5',
      bg: 'rgba(79, 70, 229, 0.08)',
      to: '/admin/events',
    },
    {
      id: 'import-students',
      label: 'Import Students',
      icon: FiUpload,
      color: '#0891b2',
      bg: 'rgba(8, 145, 178, 0.08)',
      to: '/admin/students?action=import',
    },
    {
      id: 'manage-live',
      label: 'Manage Live',
      icon: FiRadio,
      color: '#dc2626',
      bg: 'rgba(220, 38, 38, 0.08)',
      to: '/admin/playground',
    },
    {
      id: 'generate-report',
      label: 'Generate Report',
      icon: FiBarChart2,
      color: '#16a34a',
      bg: 'rgba(22, 163, 74, 0.08)',
      to: '/admin/competition-reports',
    },
    {
      id: 'platform-settings',
      label: 'Platform Settings',
      icon: FiSettings,
      color: '#475569',
      bg: 'rgba(100, 116, 139, 0.09)',
      to: '/admin/profile',
    },
  ];

  return (
    <section className="adm-card" aria-label="Quick Actions">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">
            <FiZap size={16} style={{ color: 'var(--adm-purple)' }} />
            Quick Actions
          </h2>
          <div className="adm-card-sub">Frequently used admin tools</div>
        </div>
      </div>

      <div className="adm-qa-grid">
        {actions.map(action => {
          const Icon = action.icon;
          const inner = (
            <>
              <span style={{ color: action.color, display: 'inline-flex' }}>
                <Icon size={20} />
              </span>
              <span>{action.label}</span>
            </>
          );

          if (action.onClick) {
            return (
              <button
                key={action.id}
                type="button"
                className="adm-qa-tile"
                style={{ background: action.bg }}
                onClick={action.onClick}
              >
                {inner}
              </button>
            );
          }

          return (
            <Link
              key={action.id}
              to={action.to}
              className="adm-qa-tile"
              style={{ background: action.bg }}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
