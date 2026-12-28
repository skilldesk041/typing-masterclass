import { useLocation } from 'react-router-dom';
import { FiDownload, FiRefreshCw, FiX } from 'react-icons/fi';
import { usePWA } from '../hooks/usePWA';

// Never interrupt active typing, competitions, payments, or download page
const SUPPRESSED_PATHS = ['/practice', '/playground', '/compete', '/payment', '/download', '/admin'];

export default function PWABanner() {
  const location = useLocation();
  const {
    canInstallNatively,
    isInstalled,
    bannerDismissed,
    updateAvailable,
    promptInstall,
    applyUpdate,
    dismissUpdate,
    dismissBanner,
  } = usePWA();

  const isSuppressed = SUPPRESSED_PATHS.some(p => location.pathname.startsWith(p));
  if (isSuppressed) return null;

  if (updateAvailable) {
    return (
      <div
        role="status"
        style={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          left: 16,
          maxWidth: 420,
          marginLeft: 'auto',
          zIndex: 900,
          background: 'var(--bg-secondary)',
          border: '1px solid var(--bg-glass-border)',
          borderRadius: 12,
          padding: '12px 14px',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <FiRefreshCw size={18} style={{ color: 'var(--accent-primary)', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600, fontSize: 13 }}>Update Available</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>A new version of Z Typers is ready.</div>
        </div>
        <button type="button" className="btn btn-sm btn-primary" onClick={applyUpdate}>Update</button>
        <button type="button" className="btn-icon" style={{ width: 28, height: 28 }} onClick={dismissUpdate} aria-label="Dismiss update">
          <FiX size={14} />
        </button>
      </div>
    );
  }

  if (!canInstallNatively || isInstalled || bannerDismissed) return null;

  return (
    <div
      role="region"
      aria-label="Install Z Typers app"
      style={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        left: 16,
        maxWidth: 420,
        marginLeft: 'auto',
        zIndex: 900,
        background: 'var(--bg-secondary)',
        border: '1px solid var(--bg-glass-border)',
        borderRadius: 12,
        padding: '12px 14px',
        boxShadow: 'var(--shadow-lg)',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <img src="/icons/icon-192.png" alt="Z Typers" style={{ width: 38, height: 38, borderRadius: 9, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13 }}>Install Z Typers</div>
        <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>Quick access from your home screen</div>
      </div>
      <button type="button" className="btn btn-sm btn-primary" onClick={promptInstall}>
        <FiDownload size={13} /> Install
      </button>
      <button type="button" className="btn-icon" style={{ width: 28, height: 28 }} onClick={dismissBanner} aria-label="Dismiss install banner">
        <FiX size={14} />
      </button>
    </div>
  );
}
