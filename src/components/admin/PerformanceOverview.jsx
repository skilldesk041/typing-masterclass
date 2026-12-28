import { useMemo } from 'react';
import { ArcElement, Chart as ChartJS, Tooltip } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { FiClock, FiTarget, FiTrendingUp, FiUsers } from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext';
import { DashboardSkeleton, EmptyState } from './DashboardStates';

ChartJS.register(ArcElement, Tooltip);

function DeltaTag({ value, suffix = '%' }) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const cls = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  const sign = value > 0 ? '+' : '';
  return <span className={`adm-delta ${cls}`}>{sign}{value}{suffix}</span>;
}

export default function PerformanceOverview({ performance, loading = false }) {
  const { isDark } = useTheme();
  const eng = performance?.engagementPct;
  const hasEngagement = eng !== null && eng !== undefined && Number.isFinite(eng);

  const chartData = useMemo(() => ({
    labels: ['Engaged', 'Inactive'],
    datasets: [{
      data: hasEngagement ? [eng, Math.max(0, 100 - eng)] : [0, 100],
      backgroundColor: hasEngagement
        ? ['#2563eb', isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0']
        : [isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0', isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'],
      borderWidth: 0,
      cutout: '76%',
    }],
  }), [eng, hasEngagement, isDark]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: hasEngagement },
    },
  }), [hasEngagement]);

  return (
    <section className="adm-card" aria-label="Performance Overview">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">
            <FiTrendingUp size={16} style={{ color: 'var(--adm-primary)' }} />
            Performance
          </h2>
          <div className="adm-card-sub">Key metrics for selected period</div>
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton height={138} />
      ) : !hasEngagement && (performance?.practiceSessions || 0) === 0 ? (
        <EmptyState
          icon={<FiTrendingUp size={18} />}
          title="No performance data yet"
          message="Metrics will populate once students complete practice or match sessions."
        />
      ) : (
        <div className="adm-perf-wrap">
          <div className="adm-donut-box">
            <Doughnut data={chartData} options={options} />
            <div className="adm-donut-center">
              <div className="adm-donut-val">{hasEngagement ? `${eng}%` : '—'}</div>
              <div className="adm-donut-lbl">Engagement</div>
            </div>
          </div>

          <div className="adm-perf-metrics">
            <div className="adm-perf-row">
              <span className="adm-perf-label">
                <FiClock size={13} style={{ color: '#2563eb' }} /> Practice Sessions
              </span>
              <span className="adm-perf-val-wrap">
                <span className="adm-perf-val">{performance?.practiceSessions ?? 0}</span>
                <DeltaTag value={performance?.practiceSessionsGrowth} />
              </span>
            </div>

            <div className="adm-perf-row">
              <span className="adm-perf-label">
                <FiTarget size={13} style={{ color: '#16a34a' }} /> Avg. Accuracy
              </span>
              <span className="adm-perf-val-wrap">
                <span className="adm-perf-val">
                  {performance?.avgAccuracy !== null ? `${performance.avgAccuracy}%` : '—'}
                </span>
                <DeltaTag value={performance?.avgAccuracyGrowth} suffix="pt" />
              </span>
            </div>

            <div className="adm-perf-row">
              <span className="adm-perf-label">
                <FiTrendingUp size={13} style={{ color: '#7c3aed' }} /> Avg. WPM
              </span>
              <span className="adm-perf-val-wrap">
                <span className="adm-perf-val">
                  {performance?.avgWpm !== null ? performance.avgWpm : '—'}
                </span>
                <DeltaTag value={performance?.avgWpmGrowth} suffix="" />
              </span>
            </div>

            <div className="adm-perf-row">
              <span className="adm-perf-label">
                <FiUsers size={13} style={{ color: '#0891b2' }} /> Active Students
              </span>
              <span className="adm-perf-val-wrap">
                <span className="adm-perf-val">{performance?.activeStudents ?? 0}</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
