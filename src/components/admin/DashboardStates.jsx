import { FiAlertCircle, FiInbox, FiRefreshCw } from 'react-icons/fi';

export function DashboardSkeleton({ height = 18, width = '100%', style = {} }) {
  return (
    <div
      className="adm-skeleton"
      style={{
        height: typeof height === 'number' ? `${height}px` : height,
        width: typeof width === 'number' ? `${width}px` : width,
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export function EmptyState({ icon, title = 'No data available', message = 'There are no records for the selected period yet.' }) {
  return (
    <div className="adm-state-box">
      <div style={{
        width: 38,
        height: 38,
        borderRadius: 10,
        background: 'var(--adm-surface-alt)',
        border: '1px solid var(--adm-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--adm-text-secondary)',
      }}>
        {icon || <FiInbox size={18} />}
      </div>
      <div style={{ fontWeight: 600, color: 'var(--adm-text)', fontSize: 13 }}>{title}</div>
      <div style={{ maxWidth: 260, fontSize: 11.8 }}>{message}</div>
    </div>
  );
}

export function ErrorState({ message = 'Unable to load data.', onRetry, permissionDenied = false }) {
  return (
    <div className="adm-state-box">
      <div style={{
        width: 38,
        height: 38,
        borderRadius: 10,
        background: 'rgba(220, 38, 38, 0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--adm-error)',
      }}>
        <FiAlertCircle size={18} />
      </div>
      <div style={{ fontWeight: 600, color: 'var(--adm-error)', fontSize: 13 }}>
        {permissionDenied ? 'Permission Denied' : 'Load Error'}
      </div>
      <div style={{ maxWidth: 280, fontSize: 11.8 }}>{message}</div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="btn btn-sm btn-secondary"
          style={{ marginTop: 4, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <FiRefreshCw size={12} /> Retry
        </button>
      )}
    </div>
  );
}
