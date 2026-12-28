import { Link } from 'react-router-dom';
import { FiCalendar, FiHome, FiPlus } from 'react-icons/fi';
import { DATE_PRESETS } from '../../hooks/useAdminDashboardData';

function formatSince(createdAt) {
  if (!createdAt) return null;
  const d = new Date(createdAt);
  if (!Number.isFinite(d.getTime())) return null;
  return `Since ${d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`;
}

function formatRole(role) {
  if (!role) return 'Administrator';
  if (role === 'superadmin') return 'Super Admin';
  if (role === 'admin') return 'Administrator';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default function DashboardHeader({
  institute,
  userData,
  datePreset,
  onDatePresetChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
}) {
  const sinceLabel = formatSince(institute?.createdAt || userData?.createdAt);
  const instName = institute?.name || 'My Institute';

  return (
    <section className="adm-banner" aria-label="Admin Command Center Header">
      <div className="adm-banner-glow" aria-hidden="true" />

      <div className="adm-banner-left">
        <h1 className="adm-banner-title">Admin Command Center</h1>
        <p className="adm-banner-sub">
          Manage students, competitions, events, and platform performance.
        </p>
      </div>

      {/* Compact Branded SVG Illustration */}
      <div className="adm-banner-art" aria-hidden="true">
        <svg width="210" height="84" viewBox="0 0 210 84" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Books stack */}
          <rect x="8" y="54" width="44" height="10" rx="3" fill="#6366F1" />
          <rect x="12" y="43" width="38" height="10" rx="3" fill="#3B82F6" />
          <rect x="15" y="65" width="40" height="9" rx="3" fill="#22C55E" opacity="0.85" />
          {/* Laptop */}
          <rect x="72" y="14" width="76" height="48" rx="6" fill="#1E293B" stroke="#93C5FD" strokeWidth="2" />
          <rect x="77" y="19" width="66" height="38" rx="3" fill="url(#admScreenGrad)" />
          <path d="M112 27L102 40H110L108 50L119 36H111L112 27Z" fill="#FFFFFF" />
          <path d="M64 64H156L150 74H70L64 64Z" fill="#CBD5E1" />
          {/* Trophy */}
          <path d="M168 24H194V38C194 46 188 52 181 52C174 52 168 46 168 38V24Z" fill="#FBBF24" />
          <path d="M168 28H161C161 36 164 41 169 42" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <path d="M194 28H201C201 36 198 41 193 42" stroke="#FCD34D" strokeWidth="3" strokeLinecap="round" />
          <rect x="178" y="52" width="6" height="10" fill="#F59E0B" />
          <rect x="170" y="62" width="22" height="7" rx="2" fill="#D97706" />
          <defs>
            <linearGradient id="admScreenGrad" x1="77" y1="19" x2="143" y2="57" gradientUnits="userSpaceOnUse">
              <stop stopColor="#3B82F6" />
              <stop offset="1" stopColor="#6366F1" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="adm-banner-right">
        <div className="adm-inst-meta">
          <span className="adm-inst-icon" aria-hidden="true">
            <FiHome size={16} />
          </span>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: 13.5, color: '#fff' }}>{instName}</span>
              <span className="adm-role-pill">
                <span className="adm-role-dot" />
                {formatRole(userData?.role)}
              </span>
            </div>
            {sinceLabel && (
              <div style={{ fontSize: 11, color: 'rgba(226,232,240,0.82)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                <FiCalendar size={11} /> {sinceLabel}
              </div>
            )}
          </div>
        </div>

        <div className="adm-banner-actions">
          <select
            className="adm-date-select"
            value={datePreset}
            onChange={(e) => onDatePresetChange(e.target.value)}
            aria-label="Dashboard date range"
          >
            {DATE_PRESETS.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>

          {datePreset === 'custom' && (
            <>
              <input
                type="date"
                value={customStart}
                onChange={(e) => onCustomStartChange(e.target.value)}
                aria-label="Custom start date"
                style={{
                  height: 34,
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: 'rgba(255,255,255,0.14)',
                  color: '#fff',
                  padding: '0 8px',
                  fontSize: 11.5,
                }}
              />
              <input
                type="date"
                value={customEnd}
                onChange={(e) => onCustomEndChange(e.target.value)}
                aria-label="Custom end date"
                style={{
                  height: 34,
                  borderRadius: 8,
                  border: '1px solid rgba(255,255,255,0.28)',
                  background: 'rgba(255,255,255,0.14)',
                  color: '#fff',
                  padding: '0 8px',
                  fontSize: 11.5,
                }}
              />
            </>
          )}

          <Link to="/admin/create" className="adm-host-btn">
            <FiPlus size={14} /> Host Match
          </Link>
        </div>
      </div>
    </section>
  );
}
