import { useEffect, useRef } from 'react';
import { FiCheck, FiExternalLink, FiX } from 'react-icons/fi';
import { DeveloperIcon } from './DeveloperIconMap';
import { isValidSafeUrl, normalizeSafeImageUrl } from '../../lib/developerProfileService';

function statusClass(status) {
  return `devp-status-${String(status || 'in-development').toLowerCase().replace(/\s+/g, '-')}`;
}

export default function ProjectDetailsModal({ project, onClose }) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;
    const prevFocus = document.activeElement;
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    };
  }, [project, onClose]);

  if (!project) return null;

  const safeWebsite = isValidSafeUrl(project.websiteUrl) ? project.websiteUrl.trim() : '';
  const safeLogo = normalizeSafeImageUrl(project.logoUrl);
  const screenshots = Array.isArray(project.screenshots)
    ? project.screenshots.map(normalizeSafeImageUrl).filter(Boolean)
    : [];
  const features = Array.isArray(project.features) ? project.features.filter(Boolean) : [];
  const techStack = Array.isArray(project.techStack) ? project.techStack.filter(Boolean) : [];

  return (
    <div
      className="devp-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="devp-modal-title"
      onClick={onClose}
    >
      <div className="devp-modal" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <div className={`devp-project-logo devp-tone-${project.tone || 'blue'}`}>
              {safeLogo ? (
                <img src={safeLogo} alt={`${project.name} logo`} />
              ) : (
                <DeveloperIcon name={project.icon || 'zap'} size={24} />
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 id="devp-modal-title" style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700 }}>
                  {project.name}
                </h2>
                <span className={`devp-status-badge ${statusClass(project.status)}`}>
                  {project.status || 'In Development'}
                </span>
              </div>
              <div className="devp-project-cat" style={{ marginTop: 2 }}>{project.category}</div>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="btn-icon"
            aria-label="Close project details"
            style={{ border: '1px solid var(--bg-glass-border)', borderRadius: 10, padding: 8, background: 'var(--bg-glass)', cursor: 'pointer' }}
          >
            <FiX size={18} />
          </button>
        </div>

        <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
          {project.overview || project.shortDescription}
        </p>

        {project.objective && (
          <div style={{ padding: '14px 16px', borderRadius: 12, background: 'var(--accent-gradient-light)', borderLeft: '3px solid var(--accent-primary)', marginBottom: 16 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-accent)', marginBottom: 4 }}>
              Project Objective
            </div>
            <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-primary)' }}>{project.objective}</div>
          </div>
        )}

        {features.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, margin: '0 0 10px' }}>Key Features</h3>
            <ul className="devp-check-list">
              {features.map((feat, idx) => (
                <li key={idx} className="devp-check-item">
                  <span className="devp-check-icon"><FiCheck size={13} /></span>
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {techStack.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, margin: '0 0 8px' }}>Technology Stack</h3>
            <div className="devp-project-tech">
              {techStack.map((tech, idx) => (
                <span key={idx} className="devp-tech-tag">{tech}</span>
              ))}
            </div>
          </div>
        )}

        {screenshots.length > 0 && (
          <div style={{ marginBottom: 16 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 700, margin: '0 0 8px' }}>Product Screenshots</h3>
            <div className="devp-modal-screenshots">
              {screenshots.map((src, idx) => (
                <img key={idx} src={src} alt={`${project.name} screenshot ${idx + 1}`} loading="lazy" />
              ))}
            </div>
          </div>
        )}

        {project.releaseInfo && (
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
            <strong style={{ color: 'var(--text-primary)' }}>Release Info:</strong> {project.releaseInfo}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 10, paddingTop: 14, borderTop: '1px solid var(--bg-glass-border)' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary btn-sm">
            Close
          </button>
          {safeWebsite && (
            <a
              href={safeWebsite}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              Visit Official Website <FiExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
