import { Link } from 'react-router-dom';
import { FiArrowDownRight, FiArrowRight, FiArrowUpRight } from 'react-icons/fi';
import { DashboardSkeleton } from './DashboardStates';

export default function DashboardStatCard({
  icon,
  iconBg,
  iconColor,
  value,
  label,
  growthPct = null,
  to,
  loading = false,
  error = false,
  liveDot = false,
}) {
  const renderDelta = () => {
    if (growthPct === null || growthPct === undefined || !Number.isFinite(growthPct)) {
      return null;
    }
    if (growthPct > 0) {
      return (
        <span className="adm-delta up" title="Compared to previous period">
          <FiArrowUpRight size={11} /> +{growthPct}%
        </span>
      );
    }
    if (growthPct < 0) {
      return (
        <span className="adm-delta down" title="Compared to previous period">
          <FiArrowDownRight size={11} /> {growthPct}%
        </span>
      );
    }
    return (
      <span className="adm-delta flat" title="Compared to previous period">
        <FiArrowRight size={11} /> 0%
      </span>
    );
  };

  return (
    <Link to={to} className="adm-kpi-card">
      <div
        className="adm-kpi-icon"
        style={{ background: iconBg, color: iconColor, position: 'relative' }}
      >
        {icon}
        {liveDot && (
          <span
            className="adm-live-dot"
            style={{ position: 'absolute', top: -2, right: -2, width: 9, height: 9 }}
            title="Live activity running"
          />
        )}
      </div>

      <div className="adm-kpi-body">
        {loading ? (
          <>
            <DashboardSkeleton height={22} width={56} style={{ marginBottom: 6 }} />
            <DashboardSkeleton height={12} width="78%" />
          </>
        ) : error ? (
          <>
            <div className="adm-kpi-value" style={{ fontSize: 16, color: 'var(--adm-error)' }}>
              Unavailable
            </div>
            <div className="adm-kpi-label">{label}</div>
          </>
        ) : (
          <>
            <div className="adm-kpi-top">
              <div className="adm-kpi-value">{value}</div>
              {renderDelta()}
            </div>
            <div className="adm-kpi-label">{label}</div>
          </>
        )}
      </div>
    </Link>
  );
}
