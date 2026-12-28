import { useState } from 'react';
import { FiAlertCircle, FiCheckCircle, FiMail, FiSend } from 'react-icons/fi';
import { INQUIRY_CATEGORIES, submitDeveloperInquiry } from '../../lib/developerProfileService';

const INITIAL_FORM = {
  name: '',
  email: '',
  category: INQUIRY_CATEGORIES[0],
  subject: '',
  message: '',
  website: '', // honeypot field
};

export default function ContactForm({ config }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const update = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSubmitting(true);
    try {
      await submitDeveloperInquiry(form);
      setForm(INITIAL_FORM);
      setFeedback({
        type: 'success',
        text: 'Thank you! Your message has been received and saved successfully. We will review it shortly.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Unable to send your message right now. Please try again later.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="devp-card">
      <div className="devp-section-header">
        <div>
          <div className="devp-section-title-wrap">
            <span className="devp-section-icon"><FiMail size={18} /></span>
            <h2 className="devp-section-title">{config?.heading || 'Contact & Collaboration'}</h2>
          </div>
          <p className="devp-section-sub">
            {config?.subheading ||
              'Have project feedback, a software inquiry, an educational collaboration idea, or a technical suggestion? Send a message below.'}
          </p>
        </div>
        {config?.publicEmail && (
          <a href={`mailto:${config.publicEmail}`} className="btn btn-secondary btn-sm">
            <FiMail size={14} /> {config.publicEmail}
          </a>
        )}
      </div>

      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 15px',
            borderRadius: 12,
            marginBottom: 16,
            fontSize: 13.5,
            fontWeight: 500,
            background: feedback.type === 'success' ? 'rgba(5, 150, 105, 0.1)' : 'rgba(220, 38, 38, 0.1)',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(5, 150, 105, 0.28)' : 'rgba(220, 38, 38, 0.28)'}`,
            color: feedback.type === 'success' ? 'var(--accent-success)' : 'var(--accent-danger)',
          }}
        >
          {feedback.type === 'success' ? <FiCheckCircle size={16} /> : <FiAlertCircle size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {/* Honeypot anti-spam field */}
        <div style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }} aria-hidden="true">
          <label htmlFor="devp-hp-website">Website</label>
          <input
            id="devp-hp-website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={form.website}
            onChange={(e) => update('website', e.target.value)}
          />
        </div>

        <div className="devp-form-grid" style={{ marginBottom: 14 }}>
          <div className="devp-field">
            <label htmlFor="devp-contact-name">Your Name *</label>
            <input
              id="devp-contact-name"
              type="text"
              className="devp-input"
              placeholder="Enter your full name"
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
            />
          </div>
          <div className="devp-field">
            <label htmlFor="devp-contact-email">Email Address *</label>
            <input
              id="devp-contact-email"
              type="email"
              className="devp-input"
              placeholder="you@example.com"
              required
              maxLength={160}
              value={form.email}
              onChange={(e) => update('email', e.target.value)}
            />
          </div>
        </div>

        <div className="devp-form-grid" style={{ marginBottom: 14 }}>
          <div className="devp-field">
            <label htmlFor="devp-contact-category">Inquiry Category *</label>
            <select
              id="devp-contact-category"
              className="devp-select"
              value={form.category}
              onChange={(e) => update('category', e.target.value)}
            >
              {INQUIRY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
          <div className="devp-field">
            <label htmlFor="devp-contact-subject">Subject *</label>
            <input
              id="devp-contact-subject"
              type="text"
              className="devp-input"
              placeholder="Brief summary of your message"
              required
              maxLength={160}
              value={form.subject}
              onChange={(e) => update('subject', e.target.value)}
            />
          </div>
        </div>

        <div className="devp-field" style={{ marginBottom: 16 }}>
          <label htmlFor="devp-contact-message">Message *</label>
          <textarea
            id="devp-contact-message"
            className="devp-textarea"
            placeholder="Write your message, feedback, or collaboration details..."
            required
            maxLength={3000}
            value={form.message}
            onChange={(e) => update('message', e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <FiSend size={15} />
            {submitting ? 'Sending...' : 'Send Message'}
          </button>
        </div>
      </form>
    </section>
  );
}
