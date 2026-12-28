import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('Z Typers ErrorBoundary caught:', error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            background: 'var(--bg-primary, #f5f7fb)',
            color: 'var(--text-primary, #0f172a)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              maxWidth: 440,
              width: '100%',
              background: 'var(--bg-secondary, #ffffff)',
              border: '1px solid var(--bg-glass-border, #e2e8f0)',
              borderRadius: 16,
              padding: '28px 24px',
              boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
            }}
          >
            <img
              src="/icons/icon-192.png"
              alt="Z Typers"
              style={{ width: 52, height: 52, borderRadius: 12, marginBottom: 12 }}
            />
            <h1 style={{ fontSize: 19, fontWeight: 600, margin: '0 0 8px' }}>
              Something went wrong
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-secondary, #64748b)', margin: '0 0 18px', lineHeight: 1.5 }}>
              {this.state.message}
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Reload Page
              </button>
              <a href="/" className="btn btn-secondary">
                Go Home
              </a>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
