import {
  addDoc,
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';

export const DEVELOPER_PUBLIC_DOC = 'developer_profile_public';
export const DEVELOPER_DRAFT_DOC = 'developer_profile_draft';
export const DEVELOPER_INQUIRIES_COL = 'developer_inquiries';
const CACHE_KEY = 'ztypers_dev_profile_cache_v1';
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const STATS_CACHE_KEY = 'ztypers_dev_stats_cache_v1';
const RATE_LIMIT_KEY = 'ztypers_dev_contact_rl_v1';

export const PROJECT_STATUSES = [
  'Live',
  'In Development',
  'Beta',
  'Coming Soon',
  'Maintenance',
  'Archived',
];

export const INQUIRY_CATEGORIES = [
  'Project Feedback',
  'Software Inquiry',
  'Educational Collaboration',
  'Technical Suggestion',
  'Business Inquiry',
];

export const SOCIAL_PLATFORM_META = [
  { key: 'github', label: 'GitHub', icon: 'github', placeholder: 'https://github.com/username' },
  { key: 'linkedin', label: 'LinkedIn', icon: 'linkedin', placeholder: 'https://linkedin.com/in/username' },
  { key: 'youtube', label: 'YouTube', icon: 'youtube', placeholder: 'https://youtube.com/@channel' },
  { key: 'hashnode', label: 'Hashnode', icon: 'hashnode', placeholder: 'https://yourblog.hashnode.dev' },
  { key: 'x', label: 'X (Twitter)', icon: 'x', placeholder: 'https://x.com/username' },
  { key: 'instagram', label: 'Instagram', icon: 'instagram', placeholder: 'https://instagram.com/username' },
  { key: 'website', label: 'Website', icon: 'globe', placeholder: 'https://yourwebsite.com' },
  { key: 'email', label: 'Email', icon: 'mail', placeholder: 'name@example.com' },
];

export const DEFAULT_SECTION_ORDER = [
  { id: 'mission', label: 'Core Mission', enabled: true },
  { id: 'story_skills', label: 'My Story & Skills', enabled: true },
  { id: 'projects', label: 'Projects & Products', enabled: true },
  { id: 'why_ztypers', label: 'Why I Built Z Typers', enabled: true },
  { id: 'journey_connect', label: 'Journey & Connect', enabled: true },
  { id: 'sbci', label: 'SBCI Computer Institute', enabled: true },
  { id: 'vision', label: 'Vision & Future Goals', enabled: true },
  { id: 'contact', label: 'Contact & Collaboration', enabled: true },
  { id: 'cta', label: 'Closing Call-to-Action', enabled: true },
];

export const DEFAULT_DEVELOPER_PROFILE = {
  name: 'Vinkal Prajapati',
  title: 'Developer • Educator • Product Builder',
  photoUrl: '', // Empty uses bundled src/assets/Vinkal prajapati.jpg
  heroIntro:
    'I am the developer behind Z Typers and the founder of SBCI Computer Institute. I build educational software, digital learning platforms, and practical business tools designed to make technology more accessible, efficient, and useful.',
  experienceYears: '', // Leave empty unless verified & set by admin
  educationalInitiatives: '', // Leave empty unless verified & set by admin
  storyParagraphs: [
    'My journey combines software development, education, and entrepreneurship. Through SBCI Computer Institute, I aim to make practical computer education more accessible to students.',
    'Z Typers was developed with the goal of creating a structured platform where learners can improve their typing skills, track performance, participate in competitions, and develop confidence.',
    'My broader vision is to build useful digital products that simplify education, business management, and everyday workflows.',
  ],
  philosophy: 'Technology should make learning easier, not more complicated.',
  missions: [
    {
      id: 'build',
      title: 'Build',
      description: 'Develop useful software that solves real-world problems.',
      icon: 'rocket',
      tone: 'blue',
    },
    {
      id: 'educate',
      title: 'Educate',
      description: 'Make computer education and digital skills more accessible.',
      icon: 'award',
      tone: 'indigo',
    },
    {
      id: 'compete',
      title: 'Compete',
      description: 'Create fair, engaging, and skill-based learning competitions.',
      icon: 'users',
      tone: 'cyan',
    },
    {
      id: 'empower',
      title: 'Empower',
      description: 'Help students, educators, institutions, and businesses through technology.',
      icon: 'heart',
      tone: 'rose',
    },
  ],
  skillCategories: [
    {
      id: 'frontend',
      title: 'Frontend Development',
      skills: [
        { name: 'React', icon: 'react' },
        { name: 'Next.js', icon: 'nextjs' },
        { name: 'TypeScript', icon: 'typescript' },
        { name: 'JavaScript', icon: 'javascript' },
        { name: 'HTML', icon: 'html' },
        { name: 'CSS', icon: 'css' },
        { name: 'Tailwind CSS', icon: 'tailwind' },
      ],
    },
    {
      id: 'backend',
      title: 'Backend & Database',
      skills: [
        { name: 'Node.js', icon: 'nodejs' },
        { name: 'Firebase', icon: 'firebase' },
        { name: 'Cloud Firestore', icon: 'firestore' },
        { name: 'Firebase Authentication', icon: 'auth' },
        { name: 'Database Management', icon: 'database' },
        { name: 'API Development', icon: 'api' },
      ],
    },
    {
      id: 'infra',
      title: 'Infrastructure & Development',
      skills: [
        { name: 'Git', icon: 'git' },
        { name: 'GitHub', icon: 'github' },
        { name: 'Vercel', icon: 'vercel' },
        { name: 'Progressive Web Apps', icon: 'pwa' },
        { name: 'System Design', icon: 'layers' },
        { name: 'UI/UX Development', icon: 'layout' },
      ],
    },
  ],
  projects: [
    {
      id: 'z-typers',
      name: 'Z Typers',
      category: 'Education & Typing',
      status: 'Live',
      shortDescription:
        'A typing practice and competition platform designed to help learners improve typing speed, accuracy, and performance through structured practice and competitive events.',
      overview:
        'Z Typers is a full-featured live typing competition, practice, and institute management platform engineered for fair skill-based assessments, real-time leaderboards, and student growth.',
      objective:
        'Make typing education structured, fair, engaging, and accessible across devices for students and computer institutes.',
      features: [
        'Real-time live typing competitions & leaderboards',
        'Structured practice modes with accuracy & WPM tracking',
        'Student portal with analytics and achievement tracking',
        'Anti-cheat monitoring and server-validated scoring',
        'Institute administration, events, and certificate verification',
      ],
      techStack: ['React', 'Vite', 'Firebase', 'Cloud Firestore', 'Vercel', 'PWA'],
      websiteUrl: 'https://ztypers.vercel.app',
      logoUrl: '',
      icon: 'zap',
      tone: 'blue',
      screenshots: [],
      releaseInfo: '',
    },
    {
      id: 'certidesk',
      name: 'CertiDesk',
      category: 'Institute Management',
      status: 'In Development',
      shortDescription:
        'An educational institute management platform for student admissions, fees, attendance, examinations, marksheets, certificates, and administrative workflows.',
      overview:
        'CertiDesk streamlines everyday administrative operations for computer institutes and educational centers in one organized workspace.',
      objective:
        'Simplify admissions, fee management, exam records, and certificate generation for educators and institutes.',
      features: [
        'Student admission and batch records',
        'Fee collection and receipt management',
        'Attendance and examination tracking',
        'Marksheet and certificate workflows',
      ],
      techStack: [],
      websiteUrl: '',
      logoUrl: '',
      icon: 'award',
      tone: 'indigo',
      screenshots: [],
      releaseInfo: '',
    },
    {
      id: 'school-study',
      name: 'School Study',
      category: 'EdTech',
      status: 'In Development',
      shortDescription:
        'A digital education platform designed to support school students through accessible learning resources and educational tools.',
      overview:
        'School Study brings structured digital learning resources and practical study utilities together for school learners.',
      objective:
        'Provide clear, accessible digital learning support for students across devices.',
      features: [
        'Organized learning resources',
        'Student-friendly interface',
        'Accessible across mobile and desktop devices',
      ],
      techStack: [],
      websiteUrl: '',
      logoUrl: '',
      icon: 'book',
      tone: 'green',
      screenshots: [],
      releaseInfo: '',
    },
    {
      id: 'mera-vyapar',
      name: 'Mera Vyapar',
      category: 'Business Management',
      status: 'In Development',
      shortDescription:
        'A business management and billing solution designed to simplify sales, inventory, financial records, and everyday business operations.',
      overview:
        'Mera Vyapar helps small and growing businesses organize daily billing, inventory tracking, and core financial records with ease.',
      objective:
        'Replace scattered manual records with a straightforward, reliable business workflow tool.',
      features: [
        'Sales and billing workflows',
        'Inventory and stock tracking',
        'Organized financial record keeping',
      ],
      techStack: [],
      websiteUrl: '',
      logoUrl: '',
      icon: 'chart',
      tone: 'amber',
      screenshots: [],
      releaseInfo: '',
    },
    {
      id: 'tradediary',
      name: 'TradeDiary',
      category: 'Financial Record Keeping',
      status: 'In Development',
      shortDescription:
        'A trading journal and record-management platform for organizing historical transactions and reviewing performance.',
      overview:
        'TradeDiary gives individuals a disciplined space to log historical trades, review decisions, and analyze performance patterns over time.',
      objective:
        'Support structured financial record keeping and reflective performance review.',
      features: [
        'Historical transaction logging',
        'Structured trade journal entries',
        'Performance review dashboard',
      ],
      techStack: [],
      websiteUrl: '',
      logoUrl: '',
      icon: 'trending',
      tone: 'purple',
      screenshots: [],
      releaseInfo: '',
    },
    {
      id: 'packntry',
      name: 'PacknTry',
      category: 'Manufacturing & Commerce',
      status: 'In Development',
      shortDescription:
        'A commerce platform designed to connect manufacturing, wholesale, retail, inventory management, and customer purchasing workflows.',
      overview:
        'PacknTry bridges supply-chain operations from manufacturing through wholesale and retail to end-customer purchasing.',
      objective:
        'Connect inventory management and commerce workflows in a single cohesive platform.',
      features: [
        'Manufacturing to retail workflow integration',
        'Inventory and order management',
        'Customer purchasing experience',
      ],
      techStack: [],
      websiteUrl: '',
      logoUrl: '',
      icon: 'box',
      tone: 'teal',
      screenshots: [],
      releaseInfo: '',
    },
  ],
  whyBuiltZTypers: [
    'Improving typing speed and accuracy through consistent practice',
    'Making typing practice more engaging and goal-oriented',
    'Providing structured performance tracking and analytics',
    'Creating fair, transparent, skill-based typing competitions',
    'Supporting computer institutes, educators, and students',
    'Encouraging practical digital skill development',
    'Making typing education accessible across desktop and mobile devices',
  ],
  timeline: [
    {
      id: 'sbci-founder',
      title: 'Founder — SBCI Computer Institute',
      period: '',
      organization: 'SBCI Computer Institute',
      description:
        'Educational initiative focused on practical computer education, digital literacy, and career-ready technical skills.',
      icon: 'award',
      url: 'https://sbci.online',
    },
    {
      id: 'ztypers-dev',
      title: 'Developer — Z Typers & Digital Products',
      period: '',
      organization: 'Independent Product Builder',
      description:
        'Designing and building Z Typers alongside educational, institute management, and practical business software tools.',
      icon: 'code',
      url: 'https://ztypers.vercel.app',
    },
  ],
  sbci: {
    name: 'SBCI Computer Institute',
    description:
      'An educational initiative focused on practical computer education, digital literacy, and skill development.',
    websiteUrl: 'https://sbci.online',
    logoUrl: '',
    courses: ['ADCA', 'DCA', 'CCC', 'O Level', 'Tally', 'Programming'],
  },
  visionGoals: [
    {
      id: 'edtech',
      title: 'Build Accessible Educational Software',
      description: 'Create intuitive tools that help learners build foundational digital skills without friction.',
      icon: 'book',
    },
    {
      id: 'learning',
      title: 'Improve Digital Learning Experiences',
      description: 'Combine clear interfaces with measurable feedback to make learning genuinely rewarding.',
      icon: 'layout',
    },
    {
      id: 'institute',
      title: 'Simplify Institute Management',
      description: 'Reduce repetitive administrative work for educators and training centers.',
      icon: 'layers',
    },
    {
      id: 'business',
      title: 'Develop Practical Business Software',
      description: 'Deliver dependable tools for billing, inventory, and everyday operational clarity.',
      icon: 'chart',
    },
    {
      id: 'adoption',
      title: 'Support Technology Adoption',
      description: 'Help students, teachers, and small businesses adopt modern digital workflows confidently.',
      icon: 'users',
    },
    {
      id: 'scalable',
      title: 'Create Reliable & Scalable Products',
      description: 'Focus on security, performance, and maintainable engineering across every release.',
      icon: 'shield',
    },
  ],
  socialLinks: {
    github: 'https://github.com/Vinkal93',
    linkedin: '',
    youtube: '',
    hashnode: 'https://vinkal041.hashnode.dev',
    x: '',
    instagram: '',
    website: '',
    email: 'vinkal041@gmail.com',
  },
  contactConfig: {
    enabled: true,
    heading: 'Contact & Collaboration',
    subheading:
      'Have project feedback, a software inquiry, an educational collaboration idea, or a technical suggestion? Send a message below.',
    publicEmail: 'vinkal041@gmail.com',
  },
  cta: {
    heading: "Let's Build Something Great Together.",
    description:
      'Whether you are a student, educator, developer, or organization, explore opportunities to learn, collaborate, and create useful technology.',
  },
  seo: {
    title: 'About the Developer — Vinkal Prajapati',
    description:
      'Meet the developer behind Z Typers and explore educational software, digital products, technical expertise, and the vision for accessible technology.',
    canonicalUrl: '/about-developer',
    ogImage: '',
  },
  sectionOrder: DEFAULT_SECTION_ORDER,
};

// ===== Security & Validation Helpers =====

export function sanitizeText(value, maxLen = 2000) {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      out += value[i];
    }
  }
  return out.trim().slice(0, maxLen);
}

export function isValidSafeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function normalizeSafeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/')) return trimmed;
  return isValidSafeUrl(trimmed) ? trimmed : '';
}

export function mergeWithDefaults(raw) {
  if (!raw || typeof raw !== 'object') {
    return JSON.parse(JSON.stringify(DEFAULT_DEVELOPER_PROFILE));
  }
  const base = JSON.parse(JSON.stringify(DEFAULT_DEVELOPER_PROFILE));
  const merged = {
    ...base,
    ...raw,
    sbci: { ...base.sbci, ...(raw.sbci || {}) },
    socialLinks: { ...base.socialLinks, ...(raw.socialLinks || {}) },
    contactConfig: { ...base.contactConfig, ...(raw.contactConfig || {}) },
    cta: { ...base.cta, ...(raw.cta || {}) },
    seo: { ...base.seo, ...(raw.seo || {}) },
  };

  // Ensure sectionOrder contains every known section
  const existingOrder = Array.isArray(raw.sectionOrder) ? raw.sectionOrder : [];
  const validIds = new Set(DEFAULT_SECTION_ORDER.map(s => s.id));
  const normalized = [];
  const seen = new Set();
  for (const item of existingOrder) {
    if (item && validIds.has(item.id) && !seen.has(item.id)) {
      const def = DEFAULT_SECTION_ORDER.find(d => d.id === item.id);
      normalized.push({
        id: item.id,
        label: def.label,
        enabled: item.enabled !== false,
      });
      seen.add(item.id);
    }
  }
  for (const def of DEFAULT_SECTION_ORDER) {
    if (!seen.has(def.id)) normalized.push({ ...def });
  }
  merged.sectionOrder = normalized;

  // Ensure arrays stay arrays
  if (!Array.isArray(merged.storyParagraphs)) merged.storyParagraphs = base.storyParagraphs;
  if (!Array.isArray(merged.missions)) merged.missions = base.missions;
  if (!Array.isArray(merged.skillCategories)) merged.skillCategories = base.skillCategories;
  if (!Array.isArray(merged.projects)) merged.projects = base.projects;
  if (!Array.isArray(merged.whyBuiltZTypers)) merged.whyBuiltZTypers = base.whyBuiltZTypers;
  if (!Array.isArray(merged.timeline)) merged.timeline = base.timeline;
  if (!Array.isArray(merged.visionGoals)) merged.visionGoals = base.visionGoals;
  if (!Array.isArray(merged.sbci.courses)) merged.sbci.courses = base.sbci.courses;

  return merged;
}

// ===== Caching =====

function readSessionCache(key, ttl) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > ttl) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeSessionCache(key, data) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data }));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDeveloperProfileCache() {
  try {
    sessionStorage.removeItem(CACHE_KEY);
    sessionStorage.removeItem(STATS_CACHE_KEY);
  } catch {
    // Ignore
  }
}

// ===== Public & Admin Firestore Operations =====

export async function fetchPublishedDeveloperProfile({ bypassCache = false } = {}) {
  if (!bypassCache) {
    const cached = readSessionCache(CACHE_KEY, CACHE_TTL_MS);
    if (cached) return mergeWithDefaults(cached);
  }
  try {
    const snap = await getDoc(doc(db, 'appConfig', DEVELOPER_PUBLIC_DOC));
    if (snap.exists()) {
      const data = snap.data();
      writeSessionCache(CACHE_KEY, data);
      return mergeWithDefaults(data);
    }
  } catch {
    // Fall back to verified defaults if doc is not yet created or offline
  }
  return mergeWithDefaults(null);
}

export async function fetchDeveloperProfileDraft() {
  const [draftSnap, pubSnap] = await Promise.all([
    getDoc(doc(db, 'appConfig', DEVELOPER_DRAFT_DOC)).catch(() => null),
    getDoc(doc(db, 'appConfig', DEVELOPER_PUBLIC_DOC)).catch(() => null),
  ]);
  const published = pubSnap && pubSnap.exists() ? pubSnap.data() : null;
  const draft = draftSnap && draftSnap.exists() ? draftSnap.data() : null;

  return {
    draft: mergeWithDefaults(draft?.content || published),
    published: published ? mergeWithDefaults(published) : null,
    previousPublished: draft?.previousPublished ? mergeWithDefaults(draft.previousPublished) : null,
    updatedAt: draft?.updatedAt || null,
    publishedAt: published?.publishedAt || null,
    hasUnpublishedDraft: Boolean(draft?.hasUnpublishedChanges),
  };
}

export async function saveDeveloperProfileDraft(profileData, userEmail = '') {
  const clean = mergeWithDefaults(profileData);
  const existing = await getDoc(doc(db, 'appConfig', DEVELOPER_DRAFT_DOC)).catch(() => null);
  const prev = existing && existing.exists() ? existing.data().previousPublished || null : null;

  await setDoc(doc(db, 'appConfig', DEVELOPER_DRAFT_DOC), {
    content: clean,
    previousPublished: prev,
    hasUnpublishedChanges: true,
    updatedAt: new Date().toISOString(),
    updatedBy: sanitizeText(userEmail, 120),
  });
}

export async function publishDeveloperProfile(profileData, userEmail = '') {
  const clean = mergeWithDefaults(profileData);
  const now = new Date().toISOString();

  // Save current published version as previousPublished for restore support
  const existingPub = await getDoc(doc(db, 'appConfig', DEVELOPER_PUBLIC_DOC)).catch(() => null);
  const previousPublished = existingPub && existingPub.exists() ? existingPub.data() : null;

  await setDoc(doc(db, 'appConfig', DEVELOPER_PUBLIC_DOC), {
    ...clean,
    publishedAt: now,
    publishedBy: sanitizeText(userEmail, 120),
  });

  await setDoc(doc(db, 'appConfig', DEVELOPER_DRAFT_DOC), {
    content: clean,
    previousPublished: previousPublished || null,
    hasUnpublishedChanges: false,
    updatedAt: now,
    updatedBy: sanitizeText(userEmail, 120),
  });

  clearDeveloperProfileCache();
  return { publishedAt: now, previousPublished: previousPublished ? mergeWithDefaults(previousPublished) : null };
}

export async function discardDeveloperProfileDraft(userEmail = '') {
  const pubSnap = await getDoc(doc(db, 'appConfig', DEVELOPER_PUBLIC_DOC)).catch(() => null);
  const pubData = pubSnap && pubSnap.exists() ? mergeWithDefaults(pubSnap.data()) : mergeWithDefaults(null);
  const draftSnap = await getDoc(doc(db, 'appConfig', DEVELOPER_DRAFT_DOC)).catch(() => null);
  const previousPublished = draftSnap && draftSnap.exists() ? draftSnap.data().previousPublished || null : null;

  await setDoc(doc(db, 'appConfig', DEVELOPER_DRAFT_DOC), {
    content: pubData,
    previousPublished,
    hasUnpublishedChanges: false,
    updatedAt: new Date().toISOString(),
    updatedBy: sanitizeText(userEmail, 120),
  });

  return pubData;
}

// ===== Verified Platform Statistics =====

export async function fetchVerifiedPlatformStats(profile) {
  const cached = readSessionCache(STATS_CACHE_KEY, CACHE_TTL_MS);
  const projectCount = Array.isArray(profile?.projects) ? profile.projects.length : 0;

  let registeredUsers = cached?.registeredUsers ?? null;
  let completedCompetitions = cached?.completedCompetitions ?? null;

  if (!cached) {
    const [usersRes, compsRes] = await Promise.allSettled([
      getCountFromServer(collection(db, 'public_students')),
      getCountFromServer(query(collection(db, 'competitions'), where('status', '==', 'completed'))),
    ]);
    if (usersRes.status === 'fulfilled') {
      registeredUsers = usersRes.value.data().count;
    }
    if (compsRes.status === 'fulfilled') {
      completedCompetitions = compsRes.value.data().count;
    }
    writeSessionCache(STATS_CACHE_KEY, { registeredUsers, completedCompetitions });
  }

  return {
    totalProjects: projectCount > 0 ? projectCount : null,
    registeredUsers: typeof registeredUsers === 'number' && registeredUsers > 0 ? registeredUsers : null,
    completedCompetitions:
      typeof completedCompetitions === 'number' && completedCompetitions > 0 ? completedCompetitions : null,
    experienceYears: sanitizeText(profile?.experienceYears || '', 24) || null,
    educationalInitiatives: sanitizeText(profile?.educationalInitiatives || '', 24) || null,
  };
}

// ===== Contact & Inquiry Submission =====

function checkContactRateLimit() {
  try {
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    const now = Date.now();
    const list = raw ? JSON.parse(raw).filter(ts => now - ts < 60 * 60 * 1000) : [];
    if (list.length >= 3) {
      return { allowed: false, message: 'You have sent several messages recently. Please wait before submitting again.' };
    }
    if (list.length > 0 && now - list[list.length - 1] < 30 * 1000) {
      return { allowed: false, message: 'Please wait 30 seconds before sending another message.' };
    }
    return { allowed: true, list };
  } catch {
    return { allowed: true, list: [] };
  }
}

function recordContactSubmission(existingList) {
  try {
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify([...existingList, Date.now()]));
  } catch {
    // Ignore
  }
}

export async function submitDeveloperInquiry(form) {
  // Honeypot spam protection
  if (form.website && String(form.website).trim() !== '') {
    throw new Error('Submission rejected by spam filter.');
  }

  const name = sanitizeText(form.name, 100);
  const email = sanitizeText(form.email, 160).toLowerCase();
  const category = INQUIRY_CATEGORIES.includes(form.category) ? form.category : INQUIRY_CATEGORIES[0];
  const subject = sanitizeText(form.subject, 160);
  const message = sanitizeText(form.message, 3000);

  if (name.length < 2) throw new Error('Please enter your full name (at least 2 characters).');
  if (!isValidEmail(email)) throw new Error('Please enter a valid email address.');
  if (subject.length < 3) throw new Error('Please enter a brief subject (at least 3 characters).');
  if (message.length < 10) throw new Error('Please enter a message (at least 10 characters).');

  const rl = checkContactRateLimit();
  if (!rl.allowed) throw new Error(rl.message);

  const docRef = await addDoc(collection(db, DEVELOPER_INQUIRIES_COL), {
    name,
    email,
    category,
    subject,
    message,
    status: 'new',
    source: 'about-developer',
    createdAt: new Date().toISOString(),
  });

  recordContactSubmission(rl.list);
  return docRef.id;
}

export async function fetchDeveloperInquiries(maxItems = 50) {
  const q = query(
    collection(db, DEVELOPER_INQUIRIES_COL),
    orderBy('createdAt', 'desc'),
    limit(maxItems)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

// ===== Client-side Image Compression (Spark-safe Data URL) =====

export function compressImageFile(file, { maxDimension = 800, quality = 0.78, maxBytes = 180 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPEG, PNG, or WebP).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image file must be 5 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image data.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > maxBytes * 1.4 && quality > 0.5) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.6);
        }
        if (dataUrl.length > maxBytes * 1.8) {
          reject(new Error('Compressed image is still too large. Please use a smaller image or an HTTPS image URL.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
