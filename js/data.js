/**
 * Sample workspace data for Nexus Dashboard.
 * Everything here is deterministic so charts, reports and exports stay
 * consistent between page loads. The snapshot is anchored to Dec 29, 2026.
 */

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December',
];
const DAY_MS = 86_400_000;

export const DATA_AS_OF = new Date(Date.UTC(2026, 11, 29));

/** Local clock used for "x min ago" labels, since activity timestamps are local. */
export const SNAPSHOT_TIME = new Date(2026, 11, 29, 11, 0, 0);

export const WORKSPACE = {
  name: 'Northstar Labs',
  initials: 'NL',
  plan: 'Pro workspace',
};

export const DEFAULT_SETTINGS = {
  profile: {
    name: 'Alex Morgan',
    email: 'alex.morgan@northstar.io',
    role: 'Head of Growth',
    timezone: 'America/Los_Angeles',
  },
  appearance: {
    accent: 'iris',
    reduceMotion: false,
  },
  notifications: {
    digest: true,
    paymentActivity: true,
    newCustomers: true,
    projectUpdates: true,
    productUpdates: false,
    securityAlerts: true,
  },
};

export const ROLES = [
  'Founder',
  'Head of Growth',
  'Product Manager',
  'Data Analyst',
  'Operations Lead',
  'Finance Lead',
];

export const TIMEZONES = [
  { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
  { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
  { value: 'Europe/London', label: 'London (GMT / BST)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET / CEST)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST / AEDT)' },
];

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

function mulberry32(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

function shortDate(date) {
  return `${MONTHS_SHORT[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

function longDate(date) {
  return `${MONTHS_LONG[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

function scaleToTotal(weights, total) {
  const weightSum = weights.reduce((sum, value) => sum + value, 0);
  const scaled = weights.map((value) => Math.round((value / weightSum) * total));
  const roundingGap = total - scaled.reduce((sum, value) => sum + value, 0);
  scaled[scaled.length - 1] += roundingGap;
  return scaled;
}

export function percentChange(current, previous) {
  return ((current - previous) / previous) * 100;
}

/* --------------------------------------------------------------------------
   Overview metric cards
   -------------------------------------------------------------------------- */

export const overviewMetrics = [
  {
    id: 'revenue',
    label: 'Total Revenue',
    value: 1_284_320,
    format: 'currency',
    change: 12.4,
    period: 'vs. previous 30 days',
    icon: 'wallet',
    tone: 'accent',
    sparkline: [92, 96, 94, 101, 106, 103, 110, 114, 112, 121, 126, 132],
  },
  {
    id: 'users',
    label: 'Active Users',
    value: 148_296,
    format: 'number',
    change: 8.1,
    period: 'vs. previous 30 days',
    icon: 'customers',
    tone: 'sky',
    sparkline: [104, 108, 111, 109, 116, 119, 122, 126, 128, 133, 138, 148],
  },
  {
    id: 'conversion',
    label: 'Conversion Rate',
    value: 3.84,
    format: 'percent',
    change: -0.6,
    period: 'vs. previous 30 days',
    icon: 'target',
    tone: 'mint',
    sparkline: [3.6, 3.8, 3.9, 4.0, 3.95, 4.1, 4.05, 3.98, 4.02, 3.92, 3.88, 3.84],
  },
  {
    id: 'orders',
    label: 'Total Orders',
    value: 12_847,
    format: 'number',
    change: 5.2,
    period: 'vs. previous 30 days',
    icon: 'orders',
    tone: 'amber',
    sparkline: [8.9, 9.2, 9.4, 9.3, 9.8, 10.1, 10.4, 10.2, 10.9, 11.3, 11.8, 12.1],
  },
];

/* --------------------------------------------------------------------------
   Revenue chart series
   -------------------------------------------------------------------------- */

function buildDailySeries({ end, days, total, previousTotal, seed }) {
  const random = mulberry32(seed);
  const previousRandom = mulberry32(seed + 101);
  const dates = Array.from({ length: days }, (_, index) => addDays(end, index - days + 1));

  const weights = dates.map((date, index) => {
    const trend = 0.88 + 0.24 * (index / Math.max(days - 1, 1));
    const dayOfWeek = date.getUTCDay();
    const weekdayFactor = dayOfWeek === 0 ? 0.8 : dayOfWeek === 6 ? 0.86 : 1;
    return trend * weekdayFactor * (0.92 + random() * 0.16);
  });

  const previousWeights = dates.map((_, index) => {
    const trend = 0.9 + 0.16 * (index / Math.max(days - 1, 1));
    return trend * (0.9 + previousRandom() * 0.2);
  });

  return {
    labels: dates.map(shortDate),
    fullLabels: dates.map(longDate),
    values: scaleToTotal(weights, total),
    previous: scaleToTotal(previousWeights, previousTotal),
  };
}

function buildWeeklySeries({ firstWeekEnd, weeks, total, previousTotal, seed }) {
  const random = mulberry32(seed);
  const previousRandom = mulberry32(seed + 211);
  const dates = Array.from({ length: weeks }, (_, index) => addDays(firstWeekEnd, index * 7));
  const weights = dates.map(
    (_, index) => (0.9 + 0.22 * (index / (weeks - 1))) * (0.93 + random() * 0.14),
  );
  const previousWeights = dates.map(
    (_, index) => (0.92 + 0.14 * (index / (weeks - 1))) * (0.92 + previousRandom() * 0.16),
  );

  return {
    labels: dates.map(shortDate),
    fullLabels: dates.map((date) => `Week ending ${longDate(date)}`),
    values: scaleToTotal(weights, total),
    previous: scaleToTotal(previousWeights, previousTotal),
  };
}

function buildMonthlySeries({ months, total, previousTotal, seed }) {
  const random = mulberry32(seed);
  const previousRandom = mulberry32(seed + 307);
  const seasonality = [0.84, 0.87, 0.95, 0.96, 1.0, 0.98, 1.02, 1.03, 1.06, 1.08, 1.19, 1.22];
  const weights = months.map(
    (month, index) => seasonality[month] * (0.95 + random() * 0.1) + index * 0.004,
  );
  const previousWeights = months.map(
    (month, index) => seasonality[month] * (0.93 + previousRandom() * 0.12) + index * 0.002,
  );

  return {
    labels: months.map((month) => MONTHS_SHORT[month]),
    fullLabels: months.map((month) => `${MONTHS_LONG[month]} 2026`),
    values: scaleToTotal(weights, total),
    previous: scaleToTotal(previousWeights, previousTotal),
  };
}

function revenueRange({ key, label, name, compareName, total, previousTotal, ...series }) {
  return {
    key,
    label,
    name,
    compareName,
    total,
    previousTotal,
    change: percentChange(total, previousTotal),
    ...series,
  };
}

const monthsOfYear = Array.from({ length: 12 }, (_, index) => index);

export const revenueRanges = {
  '7d': revenueRange({
    key: '7d',
    label: '7D',
    name: 'Last 7 days',
    compareName: 'Previous 7 days',
    total: 318_420,
    previousTotal: 289_100,
    ...buildDailySeries({
      end: DATA_AS_OF,
      days: 7,
      total: 318_420,
      previousTotal: 289_100,
      seed: 11,
    }),
  }),
  '30d': revenueRange({
    key: '30d',
    label: '30D',
    name: 'Last 30 days',
    compareName: 'Previous 30 days',
    total: 1_284_320,
    previousTotal: 1_142_600,
    ...buildDailySeries({
      end: DATA_AS_OF,
      days: 30,
      total: 1_284_320,
      previousTotal: 1_142_600,
      seed: 23,
    }),
  }),
  '90d': revenueRange({
    key: '90d',
    label: '90D',
    name: 'Last 90 days',
    compareName: 'Previous 90 days',
    total: 3_746_980,
    previousTotal: 3_310_500,
    ...buildWeeklySeries({
      firstWeekEnd: new Date(Date.UTC(2026, 9, 4)),
      weeks: 13,
      total: 3_746_980,
      previousTotal: 3_310_500,
      seed: 37,
    }),
  }),
  '12m': revenueRange({
    key: '12m',
    label: '12M',
    name: 'Last 12 months',
    compareName: 'Previous 12 months',
    total: 14_986_400,
    previousTotal: 12_908_700,
    ...buildMonthlySeries({
      months: monthsOfYear,
      total: 14_986_400,
      previousTotal: 12_908_700,
      seed: 53,
    }),
  }),
};

export const REVENUE_RANGE_KEYS = ['7d', '30d', '90d', '12m'];

/* --------------------------------------------------------------------------
   Traffic sources
   -------------------------------------------------------------------------- */

export const TRAFFIC_TOTAL_SESSIONS = 334_557;

export const trafficSources = [
  { id: 'organic', label: 'Organic Search', sessions: 128_470, share: 38.4, change: 6.2, color: 1 },
  { id: 'direct', label: 'Direct', sessions: 89_240, share: 26.7, change: 3.4, color: 2 },
  { id: 'paid-social', label: 'Paid Social', sessions: 51_320, share: 15.3, change: 11.8, color: 3 },
  { id: 'referral', label: 'Referral', sessions: 35_890, share: 10.7, change: -2.1, color: 4 },
  { id: 'email', label: 'Email', sessions: 29_637, share: 8.9, change: 4.6, color: 5 },
];

/* --------------------------------------------------------------------------
   Transactions
   -------------------------------------------------------------------------- */

export const transactions = [
  {
    id: 'NX-20482',
    customer: 'Maya Chen',
    email: 'maya.chen@northwind.io',
    company: 'Northwind Studio',
    initials: 'MC',
    tone: 'violet',
    date: '2026-12-29T10:42:00',
    plan: 'Scale',
    billing: 'Annual',
    amount: 2388,
    status: 'Paid',
    method: 'Visa •••• 4242',
  },
  {
    id: 'NX-20481',
    customer: 'Liam O’Connor',
    email: 'billing@orionlabs.co',
    company: 'Orion Labs',
    initials: 'LO',
    tone: 'teal',
    date: '2026-12-29T09:18:00',
    plan: 'Growth',
    billing: 'Monthly',
    amount: 149,
    status: 'Paid',
    method: 'Mastercard •••• 8810',
  },
  {
    id: 'NX-20480',
    customer: 'Priya Nair',
    email: 'priya@vertexstudio.in',
    company: 'Vertex Studio',
    initials: 'PN',
    tone: 'amber',
    date: '2026-12-28T16:05:00',
    plan: 'Scale',
    billing: 'Monthly',
    amount: 249,
    status: 'Pending',
    method: 'Amex •••• 1005',
  },
  {
    id: 'NX-20479',
    customer: 'Jonas Weber',
    email: 'j.weber@helixworks.de',
    company: 'Helix Works',
    initials: 'JW',
    tone: 'blue',
    date: '2026-12-28T13:27:00',
    plan: 'Growth',
    billing: 'Annual',
    amount: 1428,
    status: 'Paid',
    method: 'Visa •••• 5192',
  },
  {
    id: 'NX-20478',
    customer: 'Sofia Reyes',
    email: 'sofia@brightpath.mx',
    company: 'Brightpath',
    initials: 'SR',
    tone: 'rose',
    date: '2026-12-28T11:54:00',
    plan: 'Starter',
    billing: 'Monthly',
    amount: 39,
    status: 'Refunded',
    method: 'Mastercard •••• 3347',
  },
  {
    id: 'NX-20477',
    customer: 'Ethan Park',
    email: 'ethan@draftly.app',
    company: 'Draftly',
    initials: 'EP',
    tone: 'violet',
    date: '2026-12-27T19:30:00',
    plan: 'Scale',
    billing: 'Monthly',
    amount: 249,
    status: 'Paid',
    method: 'Visa •••• 7721',
  },
  {
    id: 'NX-20476',
    customer: 'Amara Okafor',
    email: 'amara@lumenlabs.ng',
    company: 'Lumen Labs',
    initials: 'AO',
    tone: 'amber',
    date: '2026-12-27T15:12:00',
    plan: 'Growth',
    billing: 'Monthly',
    amount: 149,
    status: 'Failed',
    method: 'Visa •••• 4019',
  },
  {
    id: 'NX-20475',
    customer: 'Lucas Martins',
    email: 'lucas@orbitacrm.com.br',
    company: 'Órbita CRM',
    initials: 'LM',
    tone: 'teal',
    date: '2026-12-27T09:47:00',
    plan: 'Scale',
    billing: 'Annual',
    amount: 2388,
    status: 'Paid',
    method: 'Mastercard •••• 6603',
  },
  {
    id: 'NX-20474',
    customer: 'Hannah Müller',
    email: 'hannah@formundfunction.at',
    company: 'Form & Function',
    initials: 'HM',
    tone: 'blue',
    date: '2026-12-26T14:22:00',
    plan: 'Starter',
    billing: 'Annual',
    amount: 348,
    status: 'Paid',
    method: 'Visa •••• 2287',
  },
  {
    id: 'NX-20473',
    customer: 'Kenji Watanabe',
    email: 'kenji@stacksync.jp',
    company: 'StackSync',
    initials: 'KW',
    tone: 'rose',
    date: '2026-12-26T10:03:00',
    plan: 'Growth',
    billing: 'Monthly',
    amount: 149,
    status: 'Paid',
    method: 'Amex •••• 9001',
  },
  {
    id: 'NX-20472',
    customer: 'Diego Álvarez',
    email: 'diego@cuantia.co',
    company: 'Cuantía',
    initials: 'DA',
    tone: 'violet',
    date: '2026-12-25T17:41:00',
    plan: 'Scale',
    billing: 'Monthly',
    amount: 249,
    status: 'Pending',
    method: 'Visa •••• 8834',
  },
  {
    id: 'NX-20471',
    customer: 'Noah Bennett',
    email: 'noah@pinecrest.us',
    company: 'Pinecrest Co',
    initials: 'NB',
    tone: 'teal',
    date: '2026-12-25T12:16:00',
    plan: 'Starter',
    billing: 'Monthly',
    amount: 39,
    status: 'Refunded',
    method: 'Mastercard •••• 1120',
  },
  {
    id: 'NX-20470',
    customer: 'Inês Carvalho',
    email: 'ines@nortada.pt',
    company: 'Nortada',
    initials: 'IC',
    tone: 'amber',
    date: '2026-12-24T18:09:00',
    plan: 'Starter',
    billing: 'Monthly',
    amount: 39,
    status: 'Paid',
    method: 'Visa •••• 6450',
  },
  {
    id: 'NX-20469',
    customer: 'Tariq Hassan',
    email: 'tariq@cairoanalytics.eg',
    company: 'Cairo Analytics',
    initials: 'TH',
    tone: 'blue',
    date: '2026-12-24T11:35:00',
    plan: 'Scale',
    billing: 'Annual',
    amount: 2388,
    status: 'Paid',
    method: 'Mastercard •••• 9042',
  },
  {
    id: 'NX-20468',
    customer: 'Chloé Dubois',
    email: 'chloe@atelierneuf.fr',
    company: 'Atelier Neuf',
    initials: 'CD',
    tone: 'rose',
    date: '2026-12-23T15:50:00',
    plan: 'Growth',
    billing: 'Annual',
    amount: 1428,
    status: 'Paid',
    method: 'Visa •••• 3108',
  },
];

export const TRANSACTION_STATUSES = ['Paid', 'Pending', 'Refunded', 'Failed'];

/* --------------------------------------------------------------------------
   Activity feed
   -------------------------------------------------------------------------- */

export const activityFeed = [
  {
    id: 'a-01',
    type: 'billing',
    icon: 'card',
    tone: 'success',
    title: 'Payment received from Maya Chen',
    detail: 'Scale annual · $2,388.00',
    time: '12 min ago',
  },
  {
    id: 'a-02',
    type: 'customer',
    icon: 'customers',
    tone: 'accent',
    title: 'Orion Labs renewed the Growth plan',
    detail: 'Liam O’Connor · $149.00 per month',
    time: '48 min ago',
  },
  {
    id: 'a-03',
    type: 'project',
    icon: 'projects',
    tone: 'info',
    title: 'Customer Portal Redesign entered usability testing',
    detail: 'Marcus Chen · 3 tasks completed',
    time: '2 hours ago',
  },
  {
    id: 'a-04',
    type: 'support',
    icon: 'inbox',
    tone: 'warning',
    title: 'Refund requested by Sofia Reyes',
    detail: 'Order #NX-20478 · $39.00',
    time: '4 hours ago',
  },
  {
    id: 'a-05',
    type: 'billing',
    icon: 'alert',
    tone: 'danger',
    title: 'Payment failed for Amara Okafor',
    detail: 'Order #NX-20476 · retry scheduled',
    time: '6 hours ago',
  },
  {
    id: 'a-06',
    type: 'customer',
    icon: 'customers',
    tone: 'accent',
    title: 'Ethan Park invited 3 teammates',
    detail: 'Draftly · Scale plan',
    time: '9 hours ago',
  },
  {
    id: 'a-07',
    type: 'report',
    icon: 'reports',
    tone: 'info',
    title: 'Weekly performance digest was delivered',
    detail: 'Sent to 5 workspace admins',
    time: '1 day ago',
  },
  {
    id: 'a-08',
    type: 'system',
    icon: 'zap',
    tone: 'success',
    title: 'API rate limit increased to 50k requests/min',
    detail: 'Applied to all production keys',
    time: '2 days ago',
  },
];

/* --------------------------------------------------------------------------
   Projects
   -------------------------------------------------------------------------- */

export const PROJECT_STATUSES = [
  { id: 'all', label: 'All projects' },
  { id: 'active', label: 'Active' },
  { id: 'at-risk', label: 'At risk' },
  { id: 'planning', label: 'Planning' },
  { id: 'completed', label: 'Completed' },
];

export const projects = [
  {
    id: 'p-01',
    name: 'Atlas Design System',
    category: 'Design',
    description: 'Unify tokens, components and documentation across every Nexus surface.',
    status: 'active',
    progress: 78,
    tasksDone: 18,
    tasksTotal: 23,
    startDate: '2026-10-06',
    dueDate: '2027-01-24',
    tone: 'violet',
    owner: { name: 'Elena Rossi', initials: 'ER', tone: 'violet' },
    team: [
      { name: 'Elena Rossi', initials: 'ER', tone: 'violet' },
      { name: 'Marcus Chen', initials: 'MC', tone: 'teal' },
      { name: 'Ava Patel', initials: 'AP', tone: 'amber' },
      { name: 'Tom Becker', initials: 'TB', tone: 'blue' },
    ],
    teamCount: 6,
    milestones: [
      { title: 'Token audit', done: true, date: 'Dec 5' },
      { title: 'Component library v1', done: true, date: 'Dec 18' },
      { title: 'Accessibility review', done: false, date: 'Jan 8' },
      { title: 'Documentation portal', done: false, date: 'Jan 22' },
    ],
  },
  {
    id: 'p-02',
    name: 'Mobile App v2',
    category: 'Mobile',
    description: 'A faster dashboard experience with offline snapshots and push alerts.',
    status: 'active',
    progress: 54,
    tasksDone: 13,
    tasksTotal: 24,
    startDate: '2026-11-02',
    dueDate: '2027-02-12',
    tone: 'blue',
    owner: { name: 'Jordan Lee', initials: 'JL', tone: 'blue' },
    team: [
      { name: 'Jordan Lee', initials: 'JL', tone: 'blue' },
      { name: 'Sana Qureshi', initials: 'SQ', tone: 'rose' },
      { name: 'Diego Santos', initials: 'DS', tone: 'teal' },
    ],
    teamCount: 5,
    milestones: [
      { title: 'Navigation redesign', done: true, date: 'Dec 10' },
      { title: 'Offline mode', done: true, date: 'Dec 27' },
      { title: 'Push notifications', done: false, date: 'Jan 20' },
      { title: 'Public beta release', done: false, date: 'Feb 6' },
    ],
  },
  {
    id: 'p-03',
    name: 'Billing API v3',
    category: 'Platform',
    description: 'Move invoicing to usage-based billing with proration and tax handling.',
    status: 'at-risk',
    progress: 36,
    tasksDone: 8,
    tasksTotal: 22,
    startDate: '2026-11-16',
    dueDate: '2027-01-30',
    tone: 'amber',
    riskNote: 'Tax service integration is running 6 days behind schedule.',
    owner: { name: 'Priya Shah', initials: 'PS', tone: 'amber' },
    team: [
      { name: 'Priya Shah', initials: 'PS', tone: 'amber' },
      { name: 'Noah Williams', initials: 'NW', tone: 'violet' },
      { name: 'Mei Tanaka', initials: 'MT', tone: 'teal' },
    ],
    teamCount: 4,
    milestones: [
      { title: 'Schema design', done: true, date: 'Nov 28' },
      { title: 'Proration engine', done: true, date: 'Dec 20' },
      { title: 'Tax service integration', done: false, date: 'Jan 9' },
      { title: 'Load testing and rollout', done: false, date: 'Jan 27' },
    ],
  },
  {
    id: 'p-04',
    name: 'Customer Portal Redesign',
    category: 'Web',
    description: 'A refreshed self-serve portal for plan changes, invoices and team seats.',
    status: 'active',
    progress: 92,
    tasksDone: 22,
    tasksTotal: 24,
    startDate: '2026-09-14',
    dueDate: '2027-01-09',
    tone: 'teal',
    owner: { name: 'Marcus Chen', initials: 'MC', tone: 'teal' },
    team: [
      { name: 'Marcus Chen', initials: 'MC', tone: 'teal' },
      { name: 'Lena Fischer', initials: 'LF', tone: 'rose' },
      { name: 'Omar Haddad', initials: 'OH', tone: 'blue' },
    ],
    teamCount: 4,
    milestones: [
      { title: 'Research synthesis', done: true, date: 'Nov 14' },
      { title: 'High-fidelity UI', done: true, date: 'Dec 8' },
      { title: 'Usability testing', done: true, date: 'Dec 22' },
      { title: 'Engineering handoff', done: false, date: 'Jan 6' },
    ],
  },
  {
    id: 'p-05',
    name: 'Data Warehouse Migration',
    category: 'Data',
    description: 'Consolidate event streams into a governed warehouse with 13-month retention.',
    status: 'completed',
    progress: 100,
    tasksDone: 19,
    tasksTotal: 19,
    startDate: '2026-08-03',
    dueDate: '2026-12-19',
    tone: 'rose',
    owner: { name: 'Sofia Alvarez', initials: 'SA', tone: 'rose' },
    team: [
      { name: 'Sofia Alvarez', initials: 'SA', tone: 'rose' },
      { name: 'Ben Okafor', initials: 'BO', tone: 'blue' },
    ],
    teamCount: 3,
    milestones: [
      { title: 'Schema mapping', done: true, date: 'Sep 12' },
      { title: 'Backfill historical events', done: true, date: 'Nov 7' },
      { title: 'Cut over live pipelines', done: true, date: 'Dec 12' },
      { title: 'Decommission legacy cluster', done: true, date: 'Dec 19' },
    ],
  },
  {
    id: 'p-06',
    name: 'Partner Integrations Hub',
    category: 'Integrations',
    description: 'Launch a directory of certified integrations with one-click OAuth setup.',
    status: 'planning',
    progress: 12,
    tasksDone: 3,
    tasksTotal: 26,
    startDate: '2026-12-01',
    dueDate: '2027-03-06',
    tone: 'violet',
    owner: { name: 'Daniel Osei', initials: 'DO', tone: 'violet' },
    team: [
      { name: 'Daniel Osei', initials: 'DO', tone: 'violet' },
      { name: 'Hana Kim', initials: 'HK', tone: 'amber' },
    ],
    teamCount: 3,
    milestones: [
      { title: 'Scoping workshop', done: true, date: 'Dec 15' },
      { title: 'Partner certification criteria', done: false, date: 'Jan 15' },
      { title: 'OAuth sandbox', done: false, date: 'Feb 5' },
      { title: 'Directory beta', done: false, date: 'Feb 24' },
    ],
  },
];

export const PROJECT_STATUS_META = {
  active: { label: 'Active', tone: 'info' },
  'at-risk': { label: 'At risk', tone: 'warning' },
  completed: { label: 'Completed', tone: 'success' },
  planning: { label: 'Planning', tone: 'neutral' },
};

/* --------------------------------------------------------------------------
   Customers
   -------------------------------------------------------------------------- */

export const CUSTOMER_STATUSES = ['Active', 'Trial', 'Past due', 'Churned'];
export const CUSTOMER_PLANS = ['Starter', 'Growth', 'Scale'];

export const customers = [
  {
    id: 'c-01',
    name: 'Maya Chen',
    email: 'maya.chen@northwind.io',
    company: 'Northwind Studio',
    plan: 'Scale',
    status: 'Active',
    mrr: 249,
    seats: 12,
    joined: '2025-03-14',
    lastActive: '2026-12-29T10:42:00',
    health: 92,
    country: 'United States',
    initials: 'MC',
    tone: 'violet',
  },
  {
    id: 'c-02',
    name: 'Liam O’Connor',
    email: 'billing@orionlabs.co',
    company: 'Orion Labs',
    plan: 'Growth',
    status: 'Active',
    mrr: 149,
    seats: 8,
    joined: '2025-07-22',
    lastActive: '2026-12-29T09:18:00',
    health: 84,
    country: 'Ireland',
    initials: 'LO',
    tone: 'teal',
  },
  {
    id: 'c-03',
    name: 'Priya Nair',
    email: 'priya@vertexstudio.in',
    company: 'Vertex Studio',
    plan: 'Scale',
    status: 'Active',
    mrr: 249,
    seats: 15,
    joined: '2026-11-02',
    lastActive: '2026-12-28T16:05:00',
    health: 71,
    country: 'India',
    initials: 'PN',
    tone: 'amber',
  },
  {
    id: 'c-04',
    name: 'Jonas Weber',
    email: 'j.weber@helixworks.de',
    company: 'Helix Works',
    plan: 'Growth',
    status: 'Active',
    mrr: 149,
    seats: 6,
    joined: '2024-09-09',
    lastActive: '2026-12-28T13:27:00',
    health: 88,
    country: 'Germany',
    initials: 'JW',
    tone: 'blue',
  },
  {
    id: 'c-05',
    name: 'Sofia Reyes',
    email: 'sofia@brightpath.mx',
    company: 'Brightpath',
    plan: 'Starter',
    status: 'Churned',
    mrr: 0,
    seats: 3,
    joined: '2026-02-18',
    lastActive: '2026-12-28T11:54:00',
    health: 34,
    country: 'Mexico',
    initials: 'SR',
    tone: 'rose',
  },
  {
    id: 'c-06',
    name: 'Ethan Park',
    email: 'ethan@draftly.app',
    company: 'Draftly',
    plan: 'Scale',
    status: 'Active',
    mrr: 249,
    seats: 10,
    joined: '2025-11-05',
    lastActive: '2026-12-27T19:30:00',
    health: 90,
    country: 'South Korea',
    initials: 'EP',
    tone: 'violet',
  },
  {
    id: 'c-07',
    name: 'Amara Okafor',
    email: 'amara@lumenlabs.ng',
    company: 'Lumen Labs',
    plan: 'Growth',
    status: 'Past due',
    mrr: 149,
    seats: 5,
    joined: '2026-04-11',
    lastActive: '2026-12-27T15:12:00',
    health: 48,
    country: 'Nigeria',
    initials: 'AO',
    tone: 'amber',
  },
  {
    id: 'c-08',
    name: 'Lucas Martins',
    email: 'lucas@orbitacrm.com.br',
    company: 'Órbita CRM',
    plan: 'Scale',
    status: 'Active',
    mrr: 249,
    seats: 18,
    joined: '2024-06-30',
    lastActive: '2026-12-27T09:47:00',
    health: 95,
    country: 'Brazil',
    initials: 'LM',
    tone: 'teal',
  },
  {
    id: 'c-09',
    name: 'Hannah Müller',
    email: 'hannah@formundfunction.at',
    company: 'Form & Function',
    plan: 'Starter',
    status: 'Active',
    mrr: 39,
    seats: 4,
    joined: '2026-02-03',
    lastActive: '2026-12-26T14:22:00',
    health: 79,
    country: 'Austria',
    initials: 'HM',
    tone: 'blue',
  },
  {
    id: 'c-10',
    name: 'Kenji Watanabe',
    email: 'kenji@stacksync.jp',
    company: 'StackSync',
    plan: 'Growth',
    status: 'Active',
    mrr: 149,
    seats: 9,
    joined: '2025-08-19',
    lastActive: '2026-12-26T10:03:00',
    health: 82,
    country: 'Japan',
    initials: 'KW',
    tone: 'rose',
  },
  {
    id: 'c-11',
    name: 'Zara Ahmed',
    email: 'zara@meridianhq.pk',
    company: 'Meridian HQ',
    plan: 'Scale',
    status: 'Trial',
    mrr: 0,
    seats: 6,
    joined: '2026-12-15',
    lastActive: '2026-12-25T17:41:00',
    health: 72,
    country: 'Pakistan',
    initials: 'ZA',
    tone: 'violet',
  },
  {
    id: 'c-12',
    name: 'Noah Bennett',
    email: 'noah@pinecrest.us',
    company: 'Pinecrest Co',
    plan: 'Starter',
    status: 'Churned',
    mrr: 0,
    seats: 3,
    joined: '2026-05-21',
    lastActive: '2026-12-25T12:16:00',
    health: 28,
    country: 'United States',
    initials: 'NB',
    tone: 'teal',
  },
];

/* --------------------------------------------------------------------------
   Notifications
   -------------------------------------------------------------------------- */

export const notifications = [
  {
    id: 'n-01',
    type: 'billing',
    icon: 'card',
    tone: 'success',
    title: 'Payment received from Maya Chen',
    body: 'Scale annual · $2,388.00 · Order #NX-20482',
    time: '12 min ago',
    read: false,
    route: 'overview',
    section: 'transactions',
  },
  {
    id: 'n-02',
    type: 'customer',
    icon: 'customers',
    tone: 'accent',
    title: 'New trial started: Meridian HQ',
    body: 'Zara Ahmed started a 14-day Scale trial with 6 seats.',
    time: '38 min ago',
    read: false,
    route: 'customers',
    query: { focus: 'c-11' },
  },
  {
    id: 'n-03',
    type: 'project',
    icon: 'alert',
    tone: 'warning',
    title: 'Billing API v3 is at risk',
    body: 'Tax service integration is running 6 days behind schedule.',
    time: '1 hour ago',
    read: false,
    route: 'projects',
    query: { focus: 'p-03' },
  },
  {
    id: 'n-04',
    type: 'report',
    icon: 'reports',
    tone: 'info',
    title: 'Weekly performance digest is ready',
    body: 'Revenue grew 12.4% and conversion held steady at 3.84%.',
    time: '3 hours ago',
    read: false,
    route: 'reports',
  },
  {
    id: 'n-05',
    type: 'billing',
    icon: 'alert',
    tone: 'danger',
    title: 'Payment failed for Amara Okafor',
    body: 'Order #NX-20476 · $149.00. A retry is scheduled for tomorrow at 09:00.',
    time: '6 hours ago',
    read: true,
    route: 'overview',
    section: 'transactions',
  },
  {
    id: 'n-06',
    type: 'system',
    icon: 'zap',
    tone: 'info',
    title: 'API rate limit increased',
    body: 'Production keys can now send 50,000 requests per minute.',
    time: '1 day ago',
    read: true,
  },
  {
    id: 'n-07',
    type: 'security',
    icon: 'shield',
    tone: 'accent',
    title: 'New sign-in to your workspace',
    body: 'Chrome on macOS · San Francisco, US. If this wasn’t you, review your sessions.',
    time: '2 days ago',
    read: true,
    route: 'settings',
    query: { focus: 'profile' },
  },
];

/* --------------------------------------------------------------------------
   Analytics
   -------------------------------------------------------------------------- */

export const analyticsSummary = [
  {
    id: 'sessions',
    label: 'Sessions',
    value: 334_557,
    format: 'number',
    changeLabel: '+9.4%',
    direction: 'up',
    positive: true,
    icon: 'activity',
    tone: 'accent',
    note: 'vs. previous 30 days',
  },
  {
    id: 'avg-session',
    label: 'Avg. session',
    value: '3m 42s',
    changeLabel: '+6.8%',
    direction: 'up',
    positive: true,
    icon: 'clock',
    tone: 'sky',
    note: 'vs. previous 30 days',
  },
  {
    id: 'bounce',
    label: 'Bounce rate',
    value: '38.2%',
    changeLabel: '−2.1 pts',
    direction: 'down',
    positive: true,
    icon: 'target',
    tone: 'mint',
    note: 'Lower is better',
  },
  {
    id: 'pages',
    label: 'Pages per session',
    value: '4.6',
    changeLabel: '+0.3',
    direction: 'up',
    positive: true,
    icon: 'layers',
    tone: 'amber',
    note: 'vs. previous 30 days',
  },
];

function buildWeeklySessions() {
  const random = mulberry32(89);
  const firstWeek = new Date(Date.UTC(2026, 9, 5));
  const dates = Array.from({ length: 12 }, (_, index) => addDays(firstWeek, index * 7));
  const weights = dates.map(
    (_, index) => (0.84 + 0.26 * (index / 11)) * (0.95 + random() * 0.1),
  );
  const values = scaleToTotal(weights, TRAFFIC_TOTAL_SESSIONS);

  return dates.map((date, index) => ({
    label: shortDate(date),
    fullLabel: `Week of ${longDate(date)}`,
    value: values[index],
  }));
}

export const weeklySessions = buildWeeklySessions();

export const deviceBreakdown = [
  { id: 'desktop', label: 'Desktop', icon: 'monitor', sessions: 194_043, share: 58, color: 1 },
  { id: 'mobile', label: 'Mobile', icon: 'smartphone', sessions: 120_441, share: 36, color: 2 },
  { id: 'tablet', label: 'Tablet', icon: 'tablet', sessions: 20_073, share: 6, color: 4 },
];

export const funnelSteps = [
  { id: 'visited', label: 'Visited site', value: 334_557 },
  { id: 'signed-up', label: 'Signed up', value: 41_280 },
  { id: 'activated', label: 'Activated workspace', value: 21_840 },
  { id: 'trial', label: 'Started trial', value: 18_906 },
  { id: 'paid', label: 'Converted to paid', value: 12_847 },
];

export const topPages = [
  { path: '/', title: 'Home', views: 84_210, visitors: 52_480, avgTime: 142, bounceRate: 34.2 },
  { path: '/pricing', title: 'Pricing', views: 41_860, visitors: 28_910, avgTime: 118, bounceRate: 29.6 },
  { path: '/features/analytics', title: 'Analytics features', views: 32_470, visitors: 21_340, avgTime: 196, bounceRate: 41.8 },
  { path: '/blog/remote-team-metrics', title: 'Blog: Remote team metrics', views: 24_930, visitors: 19_280, avgTime: 264, bounceRate: 58.4 },
  { path: '/integrations', title: 'Integrations', views: 21_340, visitors: 14_760, avgTime: 133, bounceRate: 37.1 },
  { path: '/docs/getting-started', title: 'Docs: Getting started', views: 18_650, visitors: 11_240, avgTime: 312, bounceRate: 22.5 },
  { path: '/customers/northwind', title: 'Case study: Northwind', views: 12_480, visitors: 9_860, avgTime: 171, bounceRate: 46.3 },
  { path: '/changelog', title: 'Changelog', views: 9_740, visitors: 6_910, avgTime: 88, bounceRate: 51.2 },
  { path: '/security', title: 'Security', views: 7_320, visitors: 5_140, avgTime: 154, bounceRate: 33.7 },
  { path: '/templates/monthly-report', title: 'Template: Monthly report', views: 5_980, visitors: 3_420, avgTime: 204, bounceRate: 39.8 },
];

export const geography = [
  { country: 'United States', sessions: 112_750, share: 33.7 },
  { country: 'United Kingdom', sessions: 42_300, share: 12.6 },
  { country: 'Germany', sessions: 31_780, share: 9.5 },
  { country: 'India', sessions: 27_410, share: 8.2 },
  { country: 'Canada', sessions: 22_420, share: 6.7 },
  { country: 'Brazil', sessions: 16_730, share: 5.0 },
  { country: 'Rest of world', sessions: 81_167, share: 24.3 },
];
