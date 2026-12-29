import { logEvent } from 'firebase/analytics';
import { analytics } from './firebase';

export function trackHome(name) {
  if (analytics && navigator.doNotTrack !== '1') logEvent(analytics, name);
}
export const routes = [
  '/',
  '/practice',
  '/playground',
  '/live',
  '/leaderboard',
  '/compare',
  '/winners',
  '/events',
  '/download',
  '/enroll',
  '/about-developer',
  '/login',
  '/register',
  '#progress',
  '#faq',
  '#app',
  '#test',
];
export const defaults = {
  title: 'Typing Practice, Live Competitions & Performance Tracking',
  description:
    'Improve your typing speed and accuracy with Z Typers. Practice typing, participate in competitions, explore events, and track your performance.',
  label: 'Practice. Compete. Improve.',
  heading: 'Improve Your Typing Speed, Accuracy & Skills',
  intro:
    'Practice typing, compete live and track your progress. Build speed and accuracy with Z Typers, anywhere.',
  primary: ['Start Typing Practice', '/practice'],
  secondary: ['Explore Events', '/events'],
  image: '',
  background: 'blue',
  announcements: [],
  featured: [],
  reviews: [],
  social: [],
  sections: [
    'stats',
    'test',
    'features',
    'live',
    'app',
    'events',
    'steps',
    'progress',
    'rankings',
    'institute',
    'reviews',
    'faq',
    'cta',
  ],
  headings: {},
  descriptions: {},
  visibility: {},
  features: [
    [
      'bolt',
      'Typing Practice',
      'Build speed with daily typing tests.',
      '/practice',
    ],
    [
      'cup',
      'Live Competitions',
      'Follow typing contests in real time.',
      '/live',
    ],
    ['chart', 'Track Progress', 'Review speed and accuracy.', '#progress'],
    ['award', 'Certificates', 'Learn how to earn a certificate.', '#faq'],
    [
      'people',
      'Events & Challenges',
      'Explore upcoming typing events.',
      '/events',
    ],
    ['crown', 'Rankings & Winners', 'Meet the top performers.', '/winners'],
    ['keys', 'Playground', 'Try a shared typing session.', '/playground'],
    ['compare', 'Compare', 'Compare typing performances.', '/compare'],
  ],
  faq: [
    [
      'What is Z Typers?',
      'A typing platform for individual practice, live competitions and performance tracking.',
    ],
    [
      'How can I type faster?',
      'Start with short daily tests. Keep a steady rhythm and aim for accuracy before increasing speed.',
    ],
    [
      'Can I practice on my phone?',
      'Yes. Tap the typing field to use your mobile keyboard. A physical keyboard is useful for touch typing.',
    ],
    [
      'How do live competitions work?',
      'Check event details and eligibility before registering. Follow the organizer’s instructions to enter your round. Live shows results as the round progresses.',
    ],
    [
      'How do I install the app?',
      'Open Download for instructions specific to your device and browser.',
    ],
    [
      'Can institutes use Z Typers?',
      'Institute administrators can manage batches, run tests and review performance reports.',
    ],
    [
      'How do I track progress?',
      'Sign in to the student portal to view practice history and competition results. Quick tests here stay on your device.',
    ],
    [
      'How do I get a certificate?',
      'Certificates depend on the organizer’s eligibility rules. Check your achievements after results are published.',
    ],
    [
      'Do I need an account?',
      'The quick test works without signing in. Ask your institute for student portal access.',
    ],
  ],
  footer: [
    ['Platform', 'Practice', '/practice'],
    ['Platform', 'Playground', '/playground'],
    ['Platform', 'Live', '/live'],
    ['Platform', 'Rankings', '/leaderboard'],
    ['Platform', 'Compare', '/compare'],
    ['Platform', 'Winners', '/winners'],
    ['Resources', 'Events', '/events'],
    ['Resources', 'Download App', '/download'],
    ['Resources', 'Help & FAQ', '#faq'],
    ['Resources', 'Enroll', '/enroll'],
    ['Company', 'About the Developer', '/about-developer'],
    ['Company', 'Institute Enquiry', '/about-developer'],
  ],
};
export function parseHome(raw) {
  const c = { ...defaults, ...JSON.parse(raw) };
  const check = (ok, label) => {
    if (!ok) throw Error('Invalid ' + label);
  };
  check(
    Object.keys(c).every((k) => Object.hasOwn(defaults, k)),
    'content key',
  );
  const str = (x) => typeof x === 'string' && x.length <= 1000;
  const rows = (k, n) => {
    check(
      Array.isArray(c[k]) &&
        c[k].length <= 50 &&
        c[k].every((x) => Array.isArray(x) && x.length === n && x.every(str)),
      k,
    );
  };
  check(typeof raw === 'string' && raw.length < 300000, 'size');
  for (const k of Object.keys(defaults))
    if (typeof defaults[k] === 'string' && k !== 'image') check(str(c[k]), k);
  check(
    typeof c.image === 'string' &&
      (!c.image || /^data:image\/webp;base64,[a-z0-9+/=]+$/i.test(c.image)),
    'image',
  );
  for (const k of ['headings', 'descriptions', 'visibility'])
    check(
      c[k] && typeof c[k] === 'object' && Object.values(c[k]).every(str),
      k,
    );
  check(
    Array.isArray(c.sections) &&
      new Set(c.sections).size === c.sections.length &&
      c.sections.every((x) => defaults.sections.includes(x)),
    'sections',
  );
  check(Array.isArray(c.featured) && c.featured.every(str), 'featured');
  rows('features', 4);
  rows('faq', 2);
  rows('footer', 3);
  rows('social', 2);
  for (const [name, url] of c.social)
    check(name && /^https:\/\/[^/]/.test(url), 'social link');
  for (const pair of [c.primary, c.secondary])
    check(
      Array.isArray(pair) && str(pair[0]) && routes.includes(pair[1]),
      'button',
    );
  for (const row of [...c.features, ...c.footer])
    check(routes.includes(row.at(-1)), 'destination');
  check(
    Array.isArray(c.reviews) &&
      c.reviews.every(
        (x) =>
          str(x.name) &&
          str(x.role) &&
          str(x.quote) &&
          typeof x.approved === 'boolean' &&
          typeof x.published === 'boolean',
      ),
    'reviews',
  );
  check(
    Array.isArray(c.announcements) &&
      c.announcements.every(
        (x) =>
          str(x.text) &&
          str(x.action) &&
          str(x.icon) &&
          routes.includes(x.to) &&
          Date.parse(x.start) < Date.parse(x.end) &&
          typeof x.published === 'boolean',
      ),
    'announcement',
  );
  return c;
}
