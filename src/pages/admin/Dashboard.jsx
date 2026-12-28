import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAward,
  FiCalendar,
  FiCheckCircle,
  FiDollarSign,
  FiRadio,
  FiUsers,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useAdminDashboardData } from '../../hooks/useAdminDashboardData';
import DashboardHeader from '../../components/admin/DashboardHeader';
import DashboardStatCard from '../../components/admin/DashboardStatCard';
import QuickActionsGrid from '../../components/admin/QuickActionsGrid';
import PlatformActivityChart from '../../components/admin/PlatformActivityChart';
import RecentActivityFeed from '../../components/admin/RecentActivityFeed';
import OperationsOverview from '../../components/admin/OperationsOverview';
import PerformanceOverview from '../../components/admin/PerformanceOverview';
import SystemHealthPanel from '../../components/admin/SystemHealthPanel';
import { QuickAddStudentModal, QuickCreateBatchModal } from '../../components/admin/QuickModals';
import { ErrorState } from '../../components/admin/DashboardStates';
import Seo from '../../components/Seo';

export default function AdminDashboard() {
  const { user, userData, institute } = useAuth();
  const [datePreset, setDatePreset] = useState('7d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showCreateBatch, setShowCreateBatch] = useState(false);
  const [toast, setToast] = useState('');

  const {
    students,
    batches,
    featuredComp,
    metrics,
    recentActivity,
    health,
    loading,
    error,
    permissionDenied,
    refreshAll,
    checkHealth,
  } = useAdminDashboardData(userData?.instituteId, {
    datePreset,
    customStart,
    customEnd,
    includeHeavyData: true,
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSaved = (msg) => {
    showToast(msg);
    refreshAll();
  };

  return (
    <div className="fade-in">
      <Seo title="Admin Command Center — Z Typers" />

      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: 20,
            right: 20,
            zIndex: 500,
            background: '#0f172a',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 10,
            fontSize: 13,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
          }}
        >
          <FiCheckCircle size={15} style={{ color: '#22c55e' }} />
          {toast}
        </div>
      )}

      <DashboardHeader
        institute={institute}
        userData={userData}
        datePreset={datePreset}
        onDatePresetChange={setDatePreset}
        customStart={customStart}
        customEnd={customEnd}
        onCustomStartChange={setCustomStart}
        onCustomEndChange={setCustomEnd}
      />

      {error && (
        <div className="adm-card" style={{ marginBottom: 16 }}>
          <ErrorState
            message={error}
            permissionDenied={permissionDenied}
            onRetry={refreshAll}
          />
        </div>
      )}

      {/* 4 Primary KPI Cards */}
      <div className="adm-kpi-grid">
        <DashboardStatCard
          icon={<FiUsers size={20} />}
          iconBg="rgba(37, 99, 235, 0.12)"
          iconColor="#2563eb"
          value={metrics.studentCount}
          label="Enrolled Students"
          growthPct={metrics.studentGrowth}
          to="/admin/students"
          loading={loading}
          error={Boolean(error)}
        />
        <DashboardStatCard
          icon={<FiAward size={20} />}
          iconBg="rgba(22, 163, 74, 0.12)"
          iconColor="#16a34a"
          value={metrics.competitionCount}
          label="Competitions"
          growthPct={metrics.competitionGrowth}
          to="/admin/competition-reports"
          loading={loading}
          error={Boolean(error)}
        />
        <DashboardStatCard
          icon={<FiRadio size={20} />}
          iconBg="rgba(124, 58, 237, 0.12)"
          iconColor="#7c3aed"
          value={metrics.liveActiveCount}
          label="Live Active Matches"
          to="/live/dashboard"
          loading={loading}
          error={Boolean(error)}
          liveDot={metrics.liveActiveCount > 0}
        />
        <DashboardStatCard
          icon={<FiCalendar size={20} />}
          iconBg="rgba(79, 70, 229, 0.12)"
          iconColor="#4f46e5"
          value={metrics.scheduledEventCount}
          label="Scheduled Events"
          growthPct={metrics.eventGrowth}
          to="/admin/events"
          loading={loading}
          error={Boolean(error)}
        />
      </div>

      {/* Middle 3-Column Row: Quick Actions | Platform Activity | Recent Activity */}
      <div className="adm-mid-grid">
        <QuickActionsGrid
          onAddStudent={() => setShowAddStudent(true)}
          onCreateBatch={() => setShowCreateBatch(true)}
        />
        <PlatformActivityChart
          series={metrics.chartSeries}
          datePreset={datePreset}
          onDatePresetChange={setDatePreset}
          loading={loading}
          error={error}
          onRetry={refreshAll}
        />
        <RecentActivityFeed items={recentActivity} loading={loading} />
      </div>

      {/* Bottom 3-Column Row: Operations | Performance | System & Finance */}
      <div className="adm-bot-grid">
        <OperationsOverview metrics={metrics} loading={loading} />
        <PerformanceOverview performance={metrics.performance} loading={loading} />
        <SystemHealthPanel
          health={health}
          onRecheck={checkHealth}
          activeUsersToday={metrics.activeUsersToday}
          finance={metrics.finance}
        />
      </div>

      {/* Preserve Featured Tournament Prize Snapshot Strip (existing feature) */}
      {featuredComp && (
        <div
          className="adm-card"
          style={{
            marginTop: 16,
            borderLeft: '4px solid #d97706',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: '#d97706' }}>
                Tournament Prize Status
              </span>
              {featuredComp.financialSnapshot?.status === 'locked' ? (
                <span className="adm-delta up">PRIZE LOCKED</span>
              ) : (
                <span className="adm-delta" style={{ background: 'rgba(217,119,6,0.14)', color: '#d97706' }}>
                  DRAFT CONFIG
                </span>
              )}
            </div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>
              {featuredComp.title || 'Latest Tournament'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--adm-text-secondary)', display: 'flex', gap: 14, marginTop: 4, flexWrap: 'wrap' }}>
              <span>
                Prize Pool:{' '}
                <strong style={{ color: 'var(--adm-success)' }}>
                  ₹{featuredComp.prize || (featuredComp.financialSnapshot ? featuredComp.financialSnapshot.prizePoolPaise / 100 : 0)}
                </strong>
              </span>
              <span>
                Entry Fee:{' '}
                <strong>
                  ₹{featuredComp.financialSnapshot ? featuredComp.financialSnapshot.entryFeePaise / 100 : (featuredComp.entryFee || 0)}
                </strong>
              </span>
            </div>
          </div>

          <Link
            to={featuredComp.id ? `/admin/prize-calculator/${featuredComp.id}` : '/admin/prize-calculator'}
            className="btn btn-sm btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <FiDollarSign size={13} /> Manage Prize
          </Link>
        </div>
      )}

      {/* Quick Action Modals */}
      <QuickAddStudentModal
        open={showAddStudent}
        onClose={() => setShowAddStudent(false)}
        onSaved={handleSaved}
        batches={batches}
        existingStudents={students}
        user={user}
        userData={userData}
      />

      <QuickCreateBatchModal
        open={showCreateBatch}
        onClose={() => setShowCreateBatch(false)}
        onSaved={handleSaved}
        user={user}
        userData={userData}
      />
    </div>
  );
}
