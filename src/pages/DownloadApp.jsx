import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiCheckCircle,
  FiCopy,
  FiDownload,
  FiExternalLink,
  FiGlobe,
  FiMonitor,
  FiShare2,
  FiSmartphone,
} from 'react-icons/fi';
import { usePWA } from '../hooks/usePWA';
import { CANONICAL_DOWNLOAD_URL } from '../lib/pwaDetect';
import Seo from '../components/Seo';

const PLATFORMS = [
  {
    id: 'android',
    label: 'Android',
    icon: FiSmartphone,
    availability: 'Native PWA Install',
    steps: [
      'Open Z Typers in Google Chrome, Edge, or Samsung Internet.',
      'Tap "Install Z Typers" above (or open the browser menu ⋮).',
      'Tap "Install app" or "Add to Home screen" and confirm.',
      'Launch Z Typers directly from your home screen or app drawer.',
    ],
  },
  {
    id: 'ios',
    label: 'iPhone & iPad',
    icon: FiSmartphone,
    availability: 'Add to Home Screen',
    steps: [
      'Open Z Typers in Safari on your iPhone or iPad.',
      'Tap the Share icon at the bottom (or top bar on iPad).',
      'Scroll and select "Add to Home Screen".',
      'Keep "Open as Web App" enabled if shown, then tap "Add".',
    ],
  },
  {
    id: 'windows',
    label: 'Windows',
    icon: FiMonitor,
    availability: 'Edge / Chrome PWA',
    steps: [
      'Open Z Typers in Microsoft Edge or Google Chrome.',
      'Click "Install Z Typers" above or the install icon in the address bar.',
      'Confirm installation to pin Z Typers to your Start Menu or Taskbar.',
      'Run Z Typers in its own distraction-free window.',
    ],
  },
  {
    id: 'macos',
    label: 'macOS',
    icon: FiMonitor,
    availability: 'Safari Dock / Chrome PWA',
    steps: [
      'In Safari (macOS Sonoma+): click File → "Add to Dock".',
      'In Chrome or Edge: click the install icon in the address bar.',
      'Confirm to launch Z Typers as a standalone macOS app.',
    ],
  },
  {
    id: 'linux',
    label: 'Linux',
    icon: FiMonitor,
    availability: 'Chromium PWA',
    steps: [
      'Open Z Typers in Google Chrome, Chromium, or Microsoft Edge.',
      'Click "Install Z Typers" above or open Menu → Save and Share → Install.',
      'Launch Z Typers from your desktop application menu.',
    ],
  },
  {
    id: 'chromeos',
    label: 'Chromebook',
    icon: FiMonitor,
    availability: 'Native ChromeOS App',
    steps: [
      'Open Z Typers in Chrome on your Chromebook.',
      'Click the install icon in the address bar or "Install Z Typers" above.',
      'Access Z Typers directly from your shelf and launcher.',
    ],
  },
];

export default function DownloadApp() {
  const { env, canInstallNatively, isInstalled, installOutcome, promptInstall } = usePWA();
  const initialPlatform = PLATFORMS.some(p => p.id === env.platform) ? env.platform : 'android';
  const [selectedPlatform, setSelectedPlatform] = useState(initialPlatform);
  const [copied, setCopied] = useState(false);

  const activeMeta = PLATFORMS.find(p => p.id === selectedPlatform) || PLATFORMS[0];
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(CANONICAL_DOWNLOAD_URL)}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(CANONICAL_DOWNLOAD_URL).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Z Typers — Typing App',
          text: 'Install Z Typers for typing practice, live competitions, rankings, and events.',
          url: CANONICAL_DOWNLOAD_URL,
        });
      } catch {
        // User dismissed share sheet
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="page-container fade-in" style={{ maxWidth: 1080 }}>
      <Seo
        title="Download Z Typers — Install App on Android, iOS, Windows & Mac"
        description="Install Z Typers as a fast standalone web app on Android, iPhone, iPad, Windows, macOS, Linux, and Chromebook."
      />

      {/* Hero Section */}
      <section className="glass-card dl-hero">
        <div className="dl-hero-main">
          <img
            src="/icons/icon-192.png"
            alt="Z Typers icon"
            className="dl-hero-icon"
          />
          <div className="dl-hero-info">
            <div className="dl-hero-badges">
              <span className="ui-badge">{env.platformLabel}</span>
              <span className="ui-badge">{env.browser}</span>
              {isInstalled && (
                <span className="ui-badge" style={{ color: 'var(--accent-success)', borderColor: 'rgba(22,163,74,0.3)' }}>
                  <FiCheckCircle size={12} /> Running as App
                </span>
              )}
            </div>
            <h1 className="page-title" style={{ margin: 0, fontSize: 'clamp(22px, 3.6vw, 30px)', fontWeight: 600 }}>
              Your typing experience. Now an app.
            </h1>
            <p className="page-subtitle" style={{ marginTop: 6, fontSize: 13.5, lineHeight: 1.55 }}>
              Typing &middot; Practice &middot; Compete — install Z Typers directly from your browser without an APK or EXE.
            </p>
          </div>
        </div>

        <div className="dl-hero-actions">
          {isInstalled ? (
            <div className="btn btn-success" style={{ cursor: 'default', width: '100%' }}>
              <FiCheckCircle size={16} /> App Installed
            </div>
          ) : canInstallNatively ? (
            <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={promptInstall}>
              <FiDownload size={16} /> Install Z Typers
            </button>
          ) : (
            <a href="#install-steps" className="btn btn-primary" style={{ width: '100%' }}>
              <FiDownload size={16} /> View Install Steps
            </a>
          )}
          <Link to="/practice" className="btn btn-secondary" style={{ width: '100%' }}>
            <FiGlobe size={15} /> Continue in Browser
          </Link>
        </div>
      </section>

      {installOutcome === 'accepted' && (
        <div className="glass-card" style={{ marginBottom: 18, borderColor: 'rgba(22,163,74,0.35)', color: 'var(--accent-success)', fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 8 }}>
          <FiCheckCircle size={16} /> Installation accepted! Check your home screen or launcher.
        </div>
      )}

      {env.isInAppBrowser && (
        <div className="glass-card" style={{ marginBottom: 18, borderColor: 'rgba(217,119,6,0.4)', fontSize: 13 }}>
          <strong style={{ color: 'var(--accent-warning)' }}>Opened in {env.inAppName || 'an in-app browser'}</strong>
          <p style={{ margin: '6px 0 10px', color: 'var(--text-secondary)' }}>
            Installing web apps works best in Chrome, Edge, or Safari. Copy the link below and open it in your main browser.
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleCopy}>
              <FiCopy size={13} /> {copied ? 'Copied!' : 'Copy Website Link'}
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleShare}>
              <FiShare2 size={13} /> Share
            </button>
          </div>
        </div>
      )}

      {/* Platform Selection Grid */}
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, marginBottom: 12 }}>
        Choose Your Platform
      </h2>
      <div className="grid-3" style={{ gap: 12, marginBottom: 20 }}>
        {PLATFORMS.map(p => {
          const Icon = p.icon;
          const isSelected = selectedPlatform === p.id;
          const isDetected = env.platform === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPlatform(p.id)}
              className="glass-card"
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                border: isSelected ? '2px solid var(--accent-primary)' : '1px solid var(--bg-glass-border)',
              }}
            >
              <span style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: isSelected ? 'var(--accent-primary)' : 'var(--bg-input)',
                color: isSelected ? '#fff' : 'var(--accent-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}>
                <Icon size={18} />
              </span>
              <span style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {p.label}
                  {isDetected && <span className="ui-badge" style={{ fontSize: 10, padding: '1px 6px' }}>This Device</span>}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>{p.availability}</div>
              </span>
            </button>
          );
        })}
      </div>

      {/* Instructions + QR Code */}
      <div id="install-steps" className="grid-2" style={{ gap: 16 }}>
        <section className="glass-card">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, marginBottom: 6 }}>
            How to install on {activeMeta.label}
          </h2>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
            {activeMeta.availability} &middot; Official Progressive Web App
          </p>
          <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, lineHeight: 1.55 }}>
            {activeMeta.steps.map((step, i) => (
              <li key={i} style={{ color: 'var(--text-primary)' }}>{step}</li>
            ))}
          </ol>
        </section>

        <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', justifyContent: 'center', gap: 12 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 600, margin: 0 }}>
            Scan to open on phone
          </h2>
          <img
            src={qrUrl}
            alt="QR code to open Z Typers download page"
            width={176}
            height={176}
            loading="lazy"
            style={{ borderRadius: 12, background: '#fff', padding: 8, border: '1px solid var(--bg-glass-border)' }}
          />
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
            {CANONICAL_DOWNLOAD_URL}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button type="button" className="btn btn-sm btn-primary" onClick={handleCopy}>
              <FiCopy size={13} /> {copied ? 'Link Copied' : 'Copy Link'}
            </button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={handleShare}>
              <FiShare2 size={13} /> Share App
            </button>
          </div>
        </section>
      </div>

      {/* Honest App Details */}
      <section className="glass-card" style={{ marginTop: 16, fontSize: 12.5 }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600, marginBottom: 10 }}>App Details</h3>
        <div className="grid-4" style={{ gap: 10 }}>
          <div><span style={{ color: 'var(--text-secondary)' }}>Application</span><div style={{ fontWeight: 600 }}>Z Typers</div></div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Display Mode</span><div style={{ fontWeight: 600 }}>Standalone PWA</div></div>
          <div><span style={{ color: 'var(--text-secondary)' }}>Developer</span><div style={{ fontWeight: 600 }}>Vinkal Prajapati</div></div>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>Official URL</span>
            <div>
              <a href={CANONICAL_DOWNLOAD_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                ztypers.vercel.app <FiExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
