import { useMemo, useState } from 'react';
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { FiBarChart2 } from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext';
import { DATE_PRESETS } from '../../hooks/useAdminDashboardData';
import { DashboardSkeleton, EmptyState, ErrorState } from './DashboardStates';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

const SERIES_META = [
  { key: 'practice', label: 'Practice Sessions', color: '#2563eb', fill: 'rgba(37, 99, 235, 0.12)' },
  { key: 'matches', label: 'Live Matches', color: '#16a34a', fill: 'rgba(22, 163, 74, 0.10)' },
  { key: 'enrollments', label: 'New Enrollments', color: '#7c3aed', fill: 'rgba(124, 58, 237, 0.10)' },
];

export default function PlatformActivityChart({
  series = [],
  datePreset,
  onDatePresetChange,
  loading = false,
  error = null,
  onRetry,
}) {
  const { isDark } = useTheme();
  const [visible, setVisible] = useState({
    practice: true,
    matches: true,
    enrollments: true,
  });

  const toggleSeries = (key) => {
    setVisible(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const hasAnyData = useMemo(
    () => series.some(p => (p.practice || 0) > 0 || (p.matches || 0) > 0 || (p.enrollments || 0) > 0),
    [series]
  );

  const chartData = useMemo(() => ({
    labels: series.map(p => p.label),
    datasets: SERIES_META
      .filter(m => visible[m.key])
      .map(m => ({
        label: m.label,
        data: series.map(p => p[m.key] || 0),
        borderColor: m.color,
        backgroundColor: m.fill,
        fill: true,
        tension: 0.36,
        borderWidth: 2.2,
        pointRadius: series.length > 20 ? 1.5 : 3.2,
        pointHoverRadius: 5,
        pointBackgroundColor: m.color,
        pointBorderColor: isDark ? '#111827' : '#ffffff',
        pointBorderWidth: 1.5,
      })),
  }), [series, visible, isDark]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: isDark ? '#0f172a' : '#1e293b',
        titleColor: '#f8fafc',
        bodyColor: '#e2e8f0',
        padding: 10,
        cornerRadius: 8,
        displayColors: true,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: isDark ? '#94a3b8' : '#64748b',
          font: { size: 11 },
          maxTicksLimit: 8,
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)',
        },
        ticks: {
          precision: 0,
          color: isDark ? '#94a3b8' : '#64748b',
          font: { size: 11 },
        },
      },
    },
  }), [isDark]);

  return (
    <section className="adm-card" aria-label="Platform Activity Analytics">
      <div className="adm-card-head">
        <div>
          <h2 className="adm-card-title">
            <FiBarChart2 size={16} style={{ color: 'var(--adm-primary)' }} />
            Platform Activity
          </h2>
          <div className="adm-card-sub">Sessions, matches and enrollments over time</div>
        </div>

        <select
          value={datePreset}
          onChange={(e) => onDatePresetChange(e.target.value)}
          aria-label="Chart date range"
          style={{ height: 30, fontSize: 11.5, borderRadius: 8, padding: '0 26px 0 9px' }}
        >
          {DATE_PRESETS.filter(p => p.id !== 'custom').map(p => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
          {datePreset === 'custom' && <option value="custom">Custom Range</option>}
        </select>
      </div>

      {loading ? (
        <DashboardSkeleton height={186} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : !hasAnyData ? (
        <div style={{ height: 186, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <EmptyState
            icon={<FiBarChart2 size={18} />}
            title="No activity recorded yet"
            message="Practice sessions, live matches, and enrollments in this date range will appear here."
          />
        </div>
      ) : (
        <>
          <div style={{ height: 175, position: 'relative' }}>
            <Line data={chartData} options={options} />
          </div>
          <div className="adm-series-row">
            {SERIES_META.map(m => (
              <button
                key={m.key}
                type="button"
                className={`adm-series-pill ${visible[m.key] ? '' : 'off'}`}
                onClick={() => toggleSeries(m.key)}
                aria-pressed={visible[m.key]}
              >
                <span className="adm-series-dot" style={{ background: m.color }} />
                {m.label}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
