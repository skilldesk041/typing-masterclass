// Authoritative metadata derived from the actual Z Typers repository
// (functions/index.js, firestore.indexes.json, vercel.json, firebase.json)

export const PROJECT_ID = 'ztypers-testing';
export const FUNCTIONS_REGION = 'asia-south1';
export const FUNCTIONS_RUNTIME = 'nodejs22';
export const VERCEL_REGION = 'bom1';

export const CONSOLE_LINKS = {
  firebaseOverview: `https://console.firebase.google.com/project/${PROJECT_ID}/overview`,
  firestoreUsage: `https://console.firebase.google.com/project/${PROJECT_ID}/firestore/usage`,
  firestoreIndexes: `https://console.firebase.google.com/project/${PROJECT_ID}/firestore/indexes`,
  firestoreRules: `https://console.firebase.google.com/project/${PROJECT_ID}/firestore/rules`,
  authUsers: `https://console.firebase.google.com/project/${PROJECT_ID}/authentication/users`,
  functions: `https://console.firebase.google.com/project/${PROJECT_ID}/functions`,
  storage: `https://console.firebase.google.com/project/${PROJECT_ID}/storage`,
  gcpMonitoring: `https://console.cloud.google.com/monitoring?project=${PROJECT_ID}`,
  gcpBilling: `https://console.cloud.google.com/billing?project=${PROJECT_ID}`,
  gcpBackups: `https://console.cloud.google.com/firestore/databases/-default-/backups?project=${PROJECT_ID}`,
  vercelDashboard: 'https://vercel.com/dashboard',
};

export const COLLECTIONS_META = [
  { name: 'students', module: 'Students / Batches', note: 'Student directory records' },
  { name: 'batches', module: 'Batches', note: 'Class & schedule groups' },
  { name: 'competitions', module: 'Competitions', note: 'Hosted typing matches' },
  { name: 'competition_history', module: 'Reports / Analytics', note: 'Archived match results' },
  { name: 'events', module: 'Events', note: 'Public & institute events' },
  { name: 'enrollments', module: 'Enrollments', note: 'Enrollment inquiries' },
  { name: 'event_enrollments', module: 'Events / Finance', note: 'Event registrations' },
  { name: 'winners', module: 'Winners / Certificates', note: 'Certified winners & prizes' },
  { name: 'playground_participants', module: 'Live Playground', note: 'Current live round participants' },
  { name: 'session_logs', module: 'Login History', note: 'Device & login session logs' },
  { name: 'adminLogs', module: 'Audit Logs', note: 'Immutable admin audit trail' },
];

export const DEPLOYED_INDEXES = [
  {
    collection: 'competitions',
    fields: 'status ASC, finalizedAt ASC',
    scope: 'COLLECTION',
    status: 'Defined in firestore.indexes.json',
  },
  {
    collection: 'events',
    fields: 'published ASC, visibility ASC, eventDate ASC',
    scope: 'COLLECTION',
    status: 'Defined in firestore.indexes.json',
  },
];

export const CLOUD_FUNCTIONS_INVENTORY = [
  { name: 'getCompetitionClock', trigger: 'onCall', module: 'Competition Clock', desc: 'Authoritative server timestamp sync' },
  { name: 'startPlaygroundRound', trigger: 'onCall', module: 'Playground', desc: 'Starts synchronized live playground round' },
  { name: 'finalizeExpiredPlayground', trigger: 'onSchedule (1m)', module: 'Playground', desc: 'Auto-finalizes expired playground rounds' },
  { name: 'submitPlaygroundResult', trigger: 'onCall', module: 'Playground', desc: 'Server-verified playground score submission' },
  { name: 'submitCompetitionResult', trigger: 'onCall', module: 'Competitions', desc: 'Server-verified competition score submission' },
  { name: 'reviewParticipantAntiCheat', trigger: 'onCall', module: 'Security', desc: 'Admin adjudication for anti-cheat flags' },
  { name: 'registerForEvent', trigger: 'onCall', module: 'Events', desc: 'Transactional capacity-checked event signup' },
  { name: 'deleteEvent', trigger: 'onCall', module: 'Events', desc: 'Authorized event deletion workflow' },
  { name: 'transitionScheduledEvents', trigger: 'onSchedule (1m)', module: 'Events', desc: 'Automated event lifecycle transitions' },
  { name: 'finalizeExpiredEvents', trigger: 'onSchedule (1m)', module: 'Events', desc: 'Closes expired live events automatically' },
  { name: 'scanEventData', trigger: 'onCall', module: 'Maintenance', desc: 'Scans orphaned or stale event data' },
  { name: 'cleanVerifiedEventGhosts', trigger: 'onCall', module: 'Maintenance', desc: 'Cleans verified ghost event records' },
  { name: 'studentLogin', trigger: 'onCall', module: 'Authentication', desc: 'Custom student authentication & token issuance' },
  { name: 'changeStudentPassword', trigger: 'onCall', module: 'Authentication', desc: 'Secure student password rotation' },
  { name: 'createRazorpayOrder', trigger: 'onCall', module: 'Payments', desc: 'Creates Razorpay order server-side' },
  { name: 'verifyRazorpayPayment', trigger: 'onCall', module: 'Payments', desc: 'Verifies Razorpay signature server-side' },
  { name: 'razorpayWebhook', trigger: 'onRequest', module: 'Payments', desc: 'Handles Razorpay webhook callbacks' },
  { name: 'initSuperAdmin', trigger: 'onCall', module: 'Super Admin', desc: 'Initializes superadmin custom claim' },
  { name: 'promoteSuperAdmin', trigger: 'onCall', module: 'Super Admin', desc: 'Promotes authorized superadmin user' },
  { name: 'setUserRole', trigger: 'onCall', module: 'Roles', desc: 'Updates custom Auth role claims' },
  { name: 'toggleUserAccess', trigger: 'onCall', module: 'Roles', desc: 'Enables/disables user access' },
  { name: 'listAllUsers', trigger: 'onCall', module: 'Roles', desc: 'Lists Firebase Auth accounts for superadmin' },
  { name: 'setMaintenanceMode', trigger: 'onCall', module: 'System', desc: 'Toggles global maintenance banner' },
  { name: 'getAdminLogs', trigger: 'onCall', module: 'Audit Logs', desc: 'Reads authorized admin audit entries' },
  { name: 'forceLogoutAll', trigger: 'onCall', module: 'Security', desc: 'Revokes refresh tokens across sessions' },
  { name: 'createAdmin', trigger: 'onCall', module: 'Roles', desc: 'Creates new institute administrator' },
  { name: 'deleteAdmin', trigger: 'onCall', module: 'Roles', desc: 'Deletes administrator account safely' },
  { name: 'eraseInstituteData', trigger: 'onCall', module: 'Danger Zone', desc: 'Authorized institute data cleanup' },
];

export const VERCEL_SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

export const SPARK_REFERENCE_ALLOWANCES = [
  { resource: 'Firestore Reads', allowance: '50,000 / day', reset: 'Daily (00:00 PT)' },
  { resource: 'Firestore Writes', allowance: '20,000 / day', reset: 'Daily (00:00 PT)' },
  { resource: 'Firestore Deletes', allowance: '20,000 / day', reset: 'Daily (00:00 PT)' },
  { resource: 'Firestore Stored Data', allowance: '1 GiB', reset: 'Total stored' },
  { resource: 'Cloud Functions Invocations', allowance: '2M / month (Blaze free tier)', reset: 'Monthly' },
  { resource: 'Firebase Hosting / Bandwidth', allowance: '10 GiB / month (Spark)', reset: 'Monthly' },
];
