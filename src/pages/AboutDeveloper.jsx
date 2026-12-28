import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import {
  FiArrowRight,
  FiAward,
  FiBookOpen,
  FiCheck,
  FiCode,
  FiCompass,
  FiExternalLink,
  FiEye,
  FiGlobe,
  FiLayers,
  FiMail,
  FiPlay,
  FiRadio,
  FiTarget,
  FiType,
  FiUsers,
  FiZap,
} from 'react-icons/fi';
import Seo from '../components/Seo';
import vinkalPhoto from '../assets/Vinkal prajapati.jpg';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_DEVELOPER_PROFILE,
  fetchDeveloperProfileDraft,
  fetchPublishedDeveloperProfile,
  fetchVerifiedPlatformStats,
  isValidEmail,
  isValidSafeUrl,
  normalizeSafeImageUrl,
  SOCIAL_PLATFORM_META,
} from '../lib/developerProfileService';
import { DeveloperIcon } from '../components/developer/DeveloperIconMap';
import ProjectDetailsModal from '../components/developer/ProjectDetailsModal';
import ContactForm from '../components/developer/ContactForm';
import '../components/developer/developer.css';

function statusClass(status) {
  return `devp-status-${String(status || 'in-development').toLowerCase().replace(/\s+/g, '-')}`;
}

export default function AboutDeveloper() {
  const { user, isAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const wantsDraft = searchParams.get('preview') === 'draft';
  const adminAuthorized = Boolean(user && isAdmin());
  const shouldLoadDraft = wantsDraft && adminAuthorized;
  const prefersReducedMotion = useReducedMotion();

  const [profile, setProfile] = useState(DEFAULT_DEVELOPER_PROFILE);
  const [isDraftMode, setIsDraftMode] = useState(false);
  const [stats, setStats] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (shouldLoadDraft) {
        try {
          const { draft } = await fetchDeveloperProfileDraft();
          if (active) {
            setProfile(draft);
            setIsDraftMode(true);
            const st = await fetchVerifiedPlatformStats(draft);
            if (active) setStats(st);
          }
          return;
        } catch {
          // Fall back to published if draft read fails
        }
      }
      const pub = await fetchPublishedDeveloperProfile();
      if (active) {
        setProfile(pub);
        setIsDraftMode(false);
        const st = await fetchVerifiedPlatformStats(pub);
        if (active) setStats(st);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [shouldLoadDraft]);

  const photoSrc = normalizeSafeImageUrl(profile.photoUrl) || vinkalPhoto;

  const verifiedStats = useMemo(() => {
    if (!stats) return [];
    const items = [];
    if (stats.totalProjects != null) {
      items.push({ id: 'projects', value: `${stats.totalProjects}`, label: 'Software Projects', icon: FiLayers });
    }
    if (stats.experienceYears) {
      items.push({ id: 'exp', value: stats.experienceYears, label: 'Experience', icon: FiCode });
    }
    if (stats.registeredUsers != null) {
      items.push({ id: 'users', value: stats.registeredUsers.toLocaleString('en-IN'), label: 'Registered Users', icon: FiUsers });
    }
    if (stats.completedCompetitions != null) {
      items.push({ id: 'comps', value: stats.completedCompetitions.toLocaleString('en-IN'), label: 'Completed Competitions', icon: FiAward });
    }
    if (stats.educationalInitiatives) {
      items.push({ id: 'edu', value: stats.educationalInitiatives, label: 'Educational Initiatives', icon: FiBookOpen });
    }
    return items;
  }, [stats]);

  const activeSocials = useMemo(() => {
    const links = profile.socialLinks || {};
    return SOCIAL_PLATFORM_META.map((item) => {
      const raw = String(links[item.key] || '').trim();
      if (!raw) return null;
      if (item.key === 'email') {
        if (!isValidEmail(raw)) return null;
        return { ...item, href: `mailto:${raw}`, isExternal: false };
      }
      if (!isValidSafeUrl(raw)) return null;
      return { ...item, href: raw, isExternal: true };
    }).filter(Boolean);
  }, [profile.socialLinks]);

  const personSchema = useMemo(() => {
    const sameAs = activeSocials.filter((s) => s.isExternal).map((s) => s.href);
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: profile.name || 'Vinkal Prajapati',
      jobTitle: profile.title || 'Developer • Educator • Product Builder',
      description: profile.heroIntro,
      url: 'https://ztypers.vercel.app/about-developer',
      founderOf: {
        '@type': 'EducationalOrganization',
        name: profile.sbci?.name || 'SBCI Computer Institute',
        url: isValidSafeUrl(profile.sbci?.websiteUrl) ? profile.sbci.websiteUrl : 'https://sbci.online',
      },
    };
    if (sameAs.length > 0) schema.sameAs = sameAs;
    return schema;
  }, [profile, activeSocials]);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const revealProps = prefersReducedMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.12 },
        transition: { duration: 0.38, ease: 'easeOut' },
      };

  const renderSection = (sectionId) => {
    switch (sectionId) {
      case 'mission':
        if (!Array.isArray(profile.missions) || profile.missions.length === 0) return null;
        return (
          <div key="mission" className="devp-mission-wrap">
            <div className="devp-container">
              <div className="devp-mission-bar">
                {profile.missions.map((m, idx) => (
                  <div key={m.id || idx} className="devp-mission-item">
                    <span className={`devp-mission-icon devp-tone-${m.tone || 'blue'}`}>
                      <DeveloperIcon name={m.icon || 'rocket'} size={20} color="currentColor" />
                    </span>
                    <div>
                      <h3 className="devp-mission-title">{m.title}</h3>
                      <p className="devp-mission-desc">{m.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'story_skills':
        return (
          <Motion.div key="story_skills" className="devp-container" {...revealProps}>
            <div className="devp-two-col">
              {/* My Story */}
              <section id="story" className="devp-card">
                <div className="devp-section-header">
                  <div className="devp-section-title-wrap">
                    <span className="devp-section-icon"><FiBookOpen size={18} /></span>
                    <h2 className="devp-section-title">My Story</h2>
                  </div>
                </div>
                {(profile.storyParagraphs || []).filter(Boolean).map((p, idx) => (
                  <p key={idx} className="devp-story-text">{p}</p>
                ))}
                {profile.philosophy && (
                  <blockquote className="devp-philosophy">
                    &ldquo;{profile.philosophy}&rdquo;
                  </blockquote>
                )}
              </section>

              {/* Skills & Expertise */}
              <section id="skills" className="devp-card">
                <div className="devp-section-header">
                  <div className="devp-section-title-wrap">
                    <span className="devp-section-icon"><FiCode size={18} /></span>
                    <h2 className="devp-section-title">Skills &amp; Technical Expertise</h2>
                  </div>
                </div>
                <div className="devp-skill-groups">
                  {(profile.skillCategories || []).map((cat, idx) => {
                    if (!Array.isArray(cat.skills) || cat.skills.length === 0) return null;
                    return (
                      <div key={cat.id || idx}>
                        <div className="devp-skill-cat-title">{cat.title}</div>
                        <div className="devp-skill-grid">
                          {cat.skills.map((skill, sIdx) => (
                            <span key={`${skill.name}-${sIdx}`} className="devp-skill-pill">
                              <DeveloperIcon name={skill.icon || 'code'} size={15} />
                              <span>{skill.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </Motion.div>
        );

      case 'projects':
        if (!Array.isArray(profile.projects) || profile.projects.length === 0) return null;
        return (
          <Motion.div key="projects" className="devp-container" {...revealProps}>
            <section id="projects" className="devp-card">
              <div className="devp-section-header">
                <div>
                  <div className="devp-section-title-wrap">
                    <span className="devp-section-icon"><FiLayers size={18} /></span>
                    <h2 className="devp-section-title">My Projects &amp; Products</h2>
                  </div>
                  <p className="devp-section-sub">A growing ecosystem of educational, institute management, and practical business tools.</p>
                </div>
              </div>

              <div className="devp-projects-grid">
                {profile.projects.map((proj, idx) => {
                  const safeLogo = normalizeSafeImageUrl(proj.logoUrl);
                  const safeUrl = isValidSafeUrl(proj.websiteUrl) ? proj.websiteUrl.trim() : '';
                  const techStack = Array.isArray(proj.techStack) ? proj.techStack.filter(Boolean).slice(0, 4) : [];
                  return (
                    <article
                      key={proj.id || idx}
                      className={`devp-project-card tone-${proj.tone || 'blue'}`}
                      onClick={() => setSelectedProject(proj)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedProject(proj);
                        }
                      }}
                    >
                      <div className="devp-project-top">
                        <div className={`devp-project-logo devp-tone-${proj.tone || 'blue'}`}>
                          {safeLogo ? (
                            <img src={safeLogo} alt={`${proj.name} logo`} loading="lazy" />
                          ) : (
                            <DeveloperIcon name={proj.icon || 'zap'} size={22} />
                          )}
                        </div>
                        <span className={`devp-status-badge ${statusClass(proj.status)}`}>
                          {proj.status || 'In Development'}
                        </span>
                      </div>

                      <div>
                        <h3 className="devp-project-name">{proj.name}</h3>
                        <div className="devp-project-cat">{proj.category}</div>
                      </div>

                      <p className="devp-project-desc">{proj.shortDescription}</p>

                      {techStack.length > 0 && (
                        <div className="devp-project-tech">
                          {techStack.map((t, tIdx) => (
                            <span key={tIdx} className="devp-tech-tag">{t}</span>
                          ))}
                        </div>
                      )}

                      <div className="devp-project-footer">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProject(proj);
                          }}
                        >
                          View Project <FiArrowRight size={13} />
                        </button>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm"
                            style={{ color: 'var(--accent-primary)', padding: '6px 10px' }}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Open ${proj.name} website`}
                          >
                            Website <FiExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </Motion.div>
        );

      case 'why_ztypers':
        return (
          <Motion.div key="why_ztypers" className="devp-container" {...revealProps}>
            <section id="why-ztypers" className="devp-card">
              <div className="devp-why-grid">
                <div>
                  <div className="devp-section-header" style={{ marginBottom: 14 }}>
                    <div>
                      <div className="devp-section-title-wrap">
                        <span className="devp-section-icon"><FiZap size={18} /></span>
                        <h2 className="devp-section-title">Why I Built Z Typers</h2>
                      </div>
                      <p className="devp-section-sub">
                        Designed to give students and computer institutes a fair, structured, and engaging typing platform.
                      </p>
                    </div>
                  </div>
                  <ul className="devp-check-list">
                    {(profile.whyBuiltZTypers || []).filter(Boolean).map((point, idx) => (
                      <li key={idx} className="devp-check-item">
                        <span className="devp-check-icon"><FiCheck size={13} /></span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Live Interactive Z Typers App Preview */}
                <div className="devp-app-preview">
                  <div className="devp-app-preview-bar">
                    <span className="devp-preview-dots">
                      <span /><span /><span />
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>ztypers.vercel.app</span>
                    <FiZap size={13} style={{ color: 'var(--accent-primary)' }} />
                  </div>
                  <div className="devp-app-preview-body">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{
                        width: 36, height: 36, borderRadius: 10,
                        background: 'var(--accent-primary)', color: '#fff',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <FiZap size={18} />
                      </span>
                      <div>
                        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}>Z Typers Live Platform</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Typing &middot; Practice &middot; Compete</div>
                      </div>
                    </div>
                    <div className="devp-preview-links">
                      <Link to="/practice" className="devp-preview-link-card">
                        <FiType size={16} style={{ color: 'var(--accent-primary)' }} /> Practice
                      </Link>
                      <Link to="/live" className="devp-preview-link-card">
                        <FiRadio size={16} style={{ color: '#e11d48' }} /> Live Arena
                      </Link>
                      <Link to="/leaderboard" className="devp-preview-link-card">
                        <FiAward size={16} style={{ color: '#d97706' }} /> Rankings
                      </Link>
                      <Link to="/playground" className="devp-preview-link-card">
                        <FiPlay size={16} style={{ color: '#059669' }} /> Playground
                      </Link>
                    </div>
                    <Link to="/" className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                      Explore Z Typers <FiArrowRight size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          </Motion.div>
        );

      case 'journey_connect':
        return (
          <Motion.div key="journey_connect" className="devp-container" {...revealProps}>
            <div className="devp-two-col">
              {/* Timeline */}
              <section id="journey" className="devp-card">
                <div className="devp-section-header">
                  <div className="devp-section-title-wrap">
                    <span className="devp-section-icon"><FiCompass size={18} /></span>
                    <h2 className="devp-section-title">Developer Journey &amp; Education</h2>
                  </div>
                </div>
                {Array.isArray(profile.timeline) && profile.timeline.length > 0 ? (
                  <div className="devp-timeline">
                    {profile.timeline.map((item, idx) => {
                      const safeLink = isValidSafeUrl(item.url) ? item.url.trim() : '';
                      return (
                        <div key={item.id || idx} className="devp-timeline-item">
                          <span className="devp-timeline-dot" />
                          <h3 className="devp-timeline-title">{item.title}</h3>
                          <div className="devp-timeline-meta">
                            {[item.organization, item.period].filter(Boolean).join(' • ')}
                          </div>
                          {item.description && <p className="devp-timeline-desc">{item.description}</p>}
                          {safeLink && (
                            <a
                              href={safeLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 600, color: 'var(--accent-primary)', marginTop: 4, textDecoration: 'none' }}
                            >
                              Learn more <FiExternalLink size={12} />
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="devp-section-sub">Timeline entries will appear here once published.</p>
                )}
              </section>

              {/* Connect With Me */}
              <section id="connect" className="devp-card">
                <div className="devp-section-header">
                  <div>
                    <div className="devp-section-title-wrap">
                      <span className="devp-section-icon"><FiUsers size={18} /></span>
                      <h2 className="devp-section-title">Connect With Me</h2>
                    </div>
                    <p className="devp-section-sub">Let&apos;s build, learn, and grow together across these verified channels.</p>
                  </div>
                </div>
                {activeSocials.length > 0 ? (
                  <div className="devp-social-grid">
                    {activeSocials.map((s) => (
                      <a
                        key={s.key}
                        href={s.href}
                        target={s.isExternal ? '_blank' : undefined}
                        rel={s.isExternal ? 'noopener noreferrer' : undefined}
                        className="devp-social-card"
                      >
                        <DeveloperIcon name={s.icon} size={26} />
                        <span>{s.label}</span>
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="devp-section-sub">Public social profiles will appear here once configured.</p>
                )}
              </section>
            </div>
          </Motion.div>
        );

      case 'sbci': {
        const sbci = profile.sbci || {};
        const sbciUrl = isValidSafeUrl(sbci.websiteUrl) ? sbci.websiteUrl.trim() : '';
        const sbciLogo = normalizeSafeImageUrl(sbci.logoUrl);
        return (
          <Motion.div key="sbci" className="devp-container" {...revealProps}>
            <section id="sbci" className="devp-card devp-sbci-card">
              <div className="devp-sbci-layout">
                <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 10 }}>
                    <div style={{
                      width: 50, height: 50, borderRadius: 14,
                      background: 'var(--bg-secondary)', border: '1px solid var(--bg-glass-border)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      overflow: 'hidden', flexShrink: 0,
                    }}>
                      {sbciLogo ? (
                        <img src={sbciLogo} alt={`${sbci.name || 'SBCI'} logo`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} loading="lazy" />
                      ) : (
                        <FiAward size={24} style={{ color: 'var(--accent-primary)' }} />
                      )}
                    </div>
                    <div>
                      <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-accent)' }}>
                        Educational Initiative
                      </div>
                      <h2 className="devp-section-title" style={{ marginTop: 2 }}>
                        {sbci.name || 'SBCI Computer Institute'}
                      </h2>
                    </div>
                  </div>
                  <p className="devp-story-text" style={{ marginBottom: 0 }}>
                    {sbci.description}
                  </p>
                  {Array.isArray(sbci.courses) && sbci.courses.length > 0 && (
                    <div className="devp-course-chips">
                      {sbci.courses.map((course, idx) => (
                        <span key={idx} className="devp-course-chip">{course}</span>
                      ))}
                    </div>
                  )}
                </div>
                {sbciUrl && (
                  <a href={sbciUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                    <FiGlobe size={16} /> Visit Institute Website <FiExternalLink size={14} />
                  </a>
                )}
              </div>
            </section>
          </Motion.div>
        );
      }

      case 'vision':
        if (!Array.isArray(profile.visionGoals) || profile.visionGoals.length === 0) return null;
        return (
          <Motion.div key="vision" className="devp-container" {...revealProps}>
            <section id="vision" className="devp-card">
              <div className="devp-section-header">
                <div>
                  <div className="devp-section-title-wrap">
                    <span className="devp-section-icon"><FiTarget size={18} /></span>
                    <h2 className="devp-section-title">Developer Vision &amp; Future Goals</h2>
                  </div>
                  <p className="devp-section-sub">Ongoing goals guiding the next generation of educational and business tools.</p>
                </div>
              </div>
              <div className="devp-vision-grid">
                {profile.visionGoals.map((goal, idx) => (
                  <div key={goal.id || idx} className="devp-vision-item">
                    <span className="devp-section-icon" style={{ width: 32, height: 32 }}>
                      <DeveloperIcon name={goal.icon || 'target'} size={16} color="currentColor" />
                    </span>
                    <h3>{goal.title}</h3>
                    <p>{goal.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </Motion.div>
        );

      case 'contact':
        if (profile.contactConfig?.enabled === false) return null;
        return (
          <Motion.div key="contact" className="devp-container" {...revealProps}>
            <ContactForm config={profile.contactConfig} />
          </Motion.div>
        );

      case 'cta':
        return (
          <Motion.div key="cta" className="devp-container" {...revealProps}>
            <section className="devp-cta-banner">
              <h2>{profile.cta?.heading || "Let's Build Something Great Together."}</h2>
              <p>
                {profile.cta?.description ||
                  'Whether you are a student, educator, developer, or organization, explore opportunities to learn, collaborate, and create useful technology.'}
              </p>
              <div className="devp-cta-actions">
                <button type="button" onClick={() => scrollToSection('contact')} className="btn devp-btn-hero-secondary">
                  <FiMail size={15} /> Get in Touch
                </button>
                <Link to="/" className="btn devp-btn-hero-primary">
                  Explore Z Typers <FiArrowRight size={15} />
                </Link>
                <button type="button" onClick={() => scrollToSection('projects')} className="btn devp-btn-hero-ghost">
                  View My Projects
                </button>
              </div>
            </section>
          </Motion.div>
        );

      default:
        return null;
    }
  };

  const nameParts = String(profile.name || 'Vinkal Prajapati').trim().split(/\s+/);
  const firstName = nameParts[0];
  const restName = nameParts.slice(1).join(' ');

  return (
    <main className="devp-root">
      <Seo
        title={profile.seo?.title || 'About the Developer — Vinkal Prajapati'}
        description={
          profile.seo?.description ||
          'Meet the developer behind Z Typers and explore educational software, digital products, technical expertise, and the vision for accessible technology.'
        }
        canonicalUrl={profile.seo?.canonicalUrl || '/about-developer'}
        ogImage={normalizeSafeImageUrl(profile.seo?.ogImage) || undefined}
        schema={personSchema}
      />

      {isDraftMode && (
        <div className="devp-draft-banner">
          <FiEye size={15} />
          <span>Admin Draft Preview Mode — Unpublished changes are visible only to authorized administrators.</span>
          <Link to="/admin/profile?tab=developer" style={{ color: 'inherit', textDecoration: 'underline' }}>
            Back to Editor
          </Link>
        </div>
      )}

      {/* Hero Section */}
      <section className="devp-hero">
        <div className="devp-hero-bg-grid" />
        <div className="devp-container">
          <div className="devp-hero-inner">
            <div>
              <span className="devp-hero-badge">
                <FiZap size={13} /> About the Developer
              </span>
              <h1 className="devp-hero-name">
                Hi, I&apos;m{' '}
                <span className="devp-hero-name-accent">
                  {firstName}{restName ? ` ${restName}` : ''}
                </span>
              </h1>
              <p className="devp-hero-title">{profile.title}</p>
              <p className="devp-hero-intro">{profile.heroIntro}</p>

              <div className="devp-hero-actions">
                <button type="button" onClick={() => scrollToSection('projects')} className="btn devp-btn-hero-primary">
                  Explore My Projects <FiArrowRight size={15} />
                </button>
                <button type="button" onClick={() => scrollToSection('contact')} className="btn devp-btn-hero-secondary">
                  <FiMail size={15} /> Get in Touch
                </button>
                <Link to="/" className="btn devp-btn-hero-ghost">
                  Explore Z Typers
                </Link>
              </div>

              {verifiedStats.length > 0 && (
                <div className="devp-stats-row">
                  {verifiedStats.map((stat) => {
                    const Icon = stat.icon;
                    return (
                      <div key={stat.id} className="devp-stat-item">
                        <span className="devp-stat-value">
                          <Icon size={17} style={{ color: '#38bdf8' }} aria-hidden="true" />
                          {stat.value}
                        </span>
                        <span className="devp-stat-label">{stat.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="devp-hero-visual">
              <div className="devp-portrait-ring">
                <div className="devp-portrait-orb" />
                <div className="devp-portrait-frame">
                  <img
                    src={photoSrc}
                    alt={`${profile.name || 'Vinkal Prajapati'} — Developer of Z Typers`}
                    className="devp-portrait-img"
                  />
                </div>
                <div className="devp-portrait-chip">
                  <span className="devp-portrait-chip-icon">
                    <FiZap size={14} />
                  </span>
                  <span>Z Typers Creator</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ordered & Toggleable Sections */}
      <div className="devp-body">
        {(profile.sectionOrder || [])
          .filter((sec) => sec.enabled !== false)
          .map((sec) => renderSection(sec.id))}
      </div>

      {/* Footer matching Z Typers Landing.jsx */}
      <footer style={{
        borderTop: '1px solid var(--bg-glass-border)',
        background: 'var(--bg-secondary)',
        padding: '44px 24px 24px',
        color: 'var(--text-secondary)',
      }}>
        <div style={{
          maxWidth: '1180px', margin: '0 auto',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '32px', paddingBottom: '28px',
          borderBottom: '1px solid var(--bg-glass-border)',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', color: 'var(--text-primary)', fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 600 }}>
              <span style={{
                width: '28px', height: '28px', borderRadius: '7px',
                background: 'var(--accent-primary)', color: '#fff',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <FiZap size={14} />
              </span>
              Z Typers
            </div>
            <p style={{ fontSize: '13px', lineHeight: 1.6, color: 'var(--text-muted)', margin: 0 }}>
              Live typing competition, practice, and institute management platform built for speed and accuracy.
            </p>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '12px' }}>Platform</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
              <Link to="/practice" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Practice</Link>
              <Link to="/playground" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Playground</Link>
              <Link to="/live" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Live Arena</Link>
              <Link to="/leaderboard" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Rankings</Link>
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '12px' }}>Events</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
              <Link to="/events" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Upcoming Events</Link>
              <Link to="/winners" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Hall of Fame</Link>
              <Link to="/compare" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Compare Typists</Link>
              <Link to="/enroll" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Enroll Now</Link>
            </div>
          </div>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-primary)', marginBottom: '12px' }}>Account</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
              <Link to="/student/dashboard" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>Student Portal</Link>
              <Link to="/about-developer" style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}>About Developer</Link>
            </div>
          </div>
        </div>
        <div style={{
          maxWidth: '1180px', margin: '0 auto', paddingTop: '18px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          flexWrap: 'wrap', gap: '10px', fontSize: '12.5px', color: 'var(--text-muted)',
        }}>
          <span>&copy; 2026 Z Typers. All rights reserved.</span>
          <span>
            Built by <Link to="/about-developer" style={{ color: 'var(--accent-primary)', textDecoration: 'none', fontWeight: 500 }}>{profile.name || 'Vinkal Prajapati'}</Link>
          </span>
        </div>
      </footer>

      <ProjectDetailsModal project={selectedProject} onClose={() => setSelectedProject(null)} />
    </main>
  );
}
