import { PROJECT_STATUS_META, customers, projects, transactions } from './data.js';
import { createIcon } from './icons.js';
import { ROUTES, buildHash, navigate } from './navigation.js';
import { REPORTS } from './reports-catalog.js';
import { createAvatar, createStatusBadge } from './ui.js';
import { MOD_KEY, formatCurrency, formatDate, h, normalizeText } from './utils.js';

const GROUP_LABELS = {
  pages: 'Pages & sections',
  customers: 'Customers',
  transactions: 'Transactions',
  projects: 'Projects',
  reports: 'Reports',
};

const GROUP_LIMITS = {
  pages: 4,
  customers: 4,
  transactions: 4,
  projects: 4,
  reports: 4,
};

const PAGE_SUBTITLES = {
  overview: 'Workspace · KPIs, revenue, transactions and customer pulse',
  analytics: 'Workspace · Traffic, devices, funnel and geography',
  customers: 'Workspace · Accounts, plans, health and recurring revenue',
  reports: 'Workspace · Ready-made reports and CSV exports',
  projects: 'Workspace · Initiatives, milestones and delivery risk',
  settings: 'Manage · Profile, appearance and notifications',
};

const PAGE_KEYWORDS = {
  overview: 'dashboard home kpi metrics revenue users conversion orders summary',
  analytics: 'traffic sessions devices funnel pages geography acquisition',
  customers: 'accounts clients mrr health churn plans',
  reports: 'export csv download data',
  projects: 'initiatives milestones tasks delivery',
  settings: 'preferences profile theme accent notifications account',
};

const SECTION_ITEMS = [
  {
    title: 'Revenue overview',
    subtitle: 'Overview · Interactive revenue chart',
    icon: 'trend-up',
    href: '#/overview?section=revenue',
    keywords: 'revenue chart income sales mrr range',
  },
  {
    title: 'Traffic sources',
    subtitle: 'Overview · Sessions by acquisition channel',
    icon: 'globe',
    href: '#/overview?section=traffic',
    keywords: 'traffic sessions channels organic direct referral social email',
  },
  {
    title: 'Recent transactions',
    subtitle: 'Overview · Searchable payments and invoices',
    icon: 'card',
    href: '#/overview?section=transactions',
    keywords: 'transactions payments invoices orders billing',
  },
  {
    title: 'Project progress',
    subtitle: 'Overview · Active initiatives and delivery risk',
    icon: 'projects',
    href: '#/overview?section=projects',
    keywords: 'projects progress milestones tasks',
  },
  {
    title: 'Activity feed',
    subtitle: 'Overview · Latest events across the workspace',
    icon: 'activity',
    href: '#/overview?section=activity',
    keywords: 'activity feed events history timeline',
  },
  {
    title: 'Customer summaries',
    subtitle: 'Overview · Health of key accounts',
    icon: 'customers',
    href: '#/overview?section=customers',
    keywords: 'customers accounts health mrr key accounts',
  },
  {
    title: 'Profile settings',
    subtitle: 'Settings · Name, email, role and timezone',
    icon: 'user',
    href: '#/settings?section=profile',
    keywords: 'profile account name email role timezone',
  },
  {
    title: 'Appearance settings',
    subtitle: 'Settings · Theme, accent colour and motion',
    icon: 'palette',
    href: '#/settings?section=appearance',
    keywords: 'appearance theme dark light accent colour motion animation',
  },
  {
    title: 'Notification settings',
    subtitle: 'Settings · Email digest and alert preferences',
    icon: 'bell',
    href: '#/settings?section=notifications',
    keywords: 'notifications alerts email digest preferences',
  },
];

let searchIndex = null;
let order = 0;

function makeItem({ group, route = false, ...item }) {
  const title = String(item.title ?? '');
  const subtitle = String(item.subtitle ?? '');
  const keywords = String(item.keywords ?? '');
  return {
    group,
    route,
    order: order++,
    ...item,
    title,
    subtitle,
    titleNorm: normalizeText(title),
    subtitleNorm: normalizeText(subtitle),
    haystack: normalizeText(`${title} ${subtitle} ${keywords}`),
  };
}

function getIndex() {
  if (searchIndex) return searchIndex;
  order = 0;
  const items = [];

  ROUTES.forEach((route) => {
    items.push(
      makeItem({
        id: `page-${route.id}`,
        group: 'pages',
        route: true,
        title: route.label,
        subtitle: PAGE_SUBTITLES[route.id] ?? `${route.section} page`,
        icon: route.icon,
        tone: 'accent',
        href: buildHash(route.id),
        keywords: PAGE_KEYWORDS[route.id] ?? '',
      }),
    );
  });

  SECTION_ITEMS.forEach((section, position) => {
    items.push(
      makeItem({
        id: `section-${position}`,
        group: 'pages',
        icon: section.icon,
        tone: 'accent',
        href: section.href,
        title: section.title,
        subtitle: section.subtitle,
        keywords: section.keywords,
      }),
    );
  });

  customers.forEach((customer) => {
    items.push(
      makeItem({
        id: `customer-${customer.id}`,
        group: 'customers',
        title: customer.name,
        subtitle: `${customer.company} · ${customer.plan} plan · ${customer.country}`,
        href: buildHash('customers', { focus: customer.id }),
        media: createAvatar({ initials: customer.initials, name: customer.name, tone: customer.tone, size: 'sm' }),
        badge: createStatusBadge(customer.status),
        keywords: `${customer.email} ${customer.plan} ${customer.status} ${customer.country} ${customer.company} customer account`,
      }),
    );
  });

  transactions.forEach((transaction) => {
    items.push(
      makeItem({
        id: `transaction-${transaction.id}`,
        group: 'transactions',
        title: transaction.customer,
        subtitle: `${transaction.id} · ${transaction.company} · ${formatDate(transaction.date, 'short')}`,
        href: buildHash('overview', { section: 'transactions', q: transaction.id }),
        media: createAvatar({
          initials: transaction.initials,
          name: transaction.customer,
          tone: transaction.tone,
          size: 'sm',
        }),
        meta: formatCurrency(transaction.amount, { decimals: 2 }),
        keywords: `${transaction.id} ${transaction.email} ${transaction.company} ${transaction.plan} ${transaction.billing} ${transaction.status} ${transaction.method} ${transaction.amount} order payment invoice transaction`,
      }),
    );
  });

  projects.forEach((project) => {
    const status = PROJECT_STATUS_META[project.status] ?? { label: project.status, tone: 'neutral' };
    items.push(
      makeItem({
        id: `project-${project.id}`,
        group: 'projects',
        title: project.name,
        subtitle: `${project.category} · ${project.owner.name} · ${project.progress}% complete`,
        href: buildHash('projects', { focus: project.id }),
        icon: 'projects',
        tone: project.tone ?? 'violet',
        badge: createStatusBadge(status.label),
        keywords: `${project.description} ${project.category} ${project.owner.name} ${status.label} project initiative`,
      }),
    );
  });

  REPORTS.forEach((report) => {
    items.push(
      makeItem({
        id: `report-${report.id}`,
        group: 'reports',
        title: report.title,
        subtitle: report.description,
        href: buildHash('reports', { report: report.id }),
        icon: report.icon,
        tone: 'accent',
        meta: report.window,
        keywords: `report export csv download ${report.id}`,
      }),
    );
  });

  searchIndex = items;
  return searchIndex;
}

function scoreItem(item, tokens, phrase) {
  let score = 0;
  for (const token of tokens) {
    if (!item.haystack.includes(token)) return 0;
    if (item.titleNorm === token) score += 12;
    else if (item.titleNorm.startsWith(token)) score += 7;
    else if (item.titleNorm.includes(token)) score += 5;
    else if (item.subtitleNorm.includes(token)) score += 3;
    else score += 1;
  }
  if (item.titleNorm === phrase) score += 14;
  else if (item.titleNorm.startsWith(phrase)) score += 8;
  return score;
}

function buildGroups(rawQuery, defaultGroups = []) {
  const phrase = normalizeText(rawQuery);
  if (!phrase) return defaultGroups;

  const tokens = phrase.split(/\s+/).filter(Boolean);
  const ranked = getIndex()
    .map((item) => ({ item, score: scoreItem(item, tokens, phrase) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.item.order - b.item.order);

  return Object.keys(GROUP_LABELS)
    .map((key) => ({
      key,
      label: GROUP_LABELS[key],
      items: ranked
        .filter((entry) => entry.item.group === key)
        .slice(0, GROUP_LIMITS[key])
        .map((entry) => entry.item),
    }))
    .filter((group) => group.items.length > 0);
}

/* --------------------------------------------------------------------------
   Dialog
   -------------------------------------------------------------------------- */

let initialized = false;
let dialog = null;
let input = null;
let resultsHost = null;
let clearButton = null;
let currentGroups = [];
let flatItems = [];
let activeIndex = -1;

function createOption(item, index) {
  const media = item.media
    ? h('span', { class: 'search-option__media search-option__media--plain' }, item.media)
    : h(
        'span',
        { class: 'search-option__media', dataset: { tone: item.tone ?? 'accent' }, 'aria-hidden': 'true' },
        createIcon(item.icon ?? 'search', 'icon'),
      );

  return h(
    'div',
    {
      class: 'search-option',
      id: `search-option-${index}`,
      role: 'option',
      'aria-selected': 'false',
      onclick: () => choose(index),
      onmousemove: () => {
        if (activeIndex !== index) setActive(index, { scroll: false });
      },
    },
    media,
    h(
      'span',
      { class: 'search-option__text' },
      h('span', { class: 'search-option__title' }, item.title),
      h('span', { class: 'search-option__subtitle' }, item.subtitle),
    ),
    item.badge
      ? h('span', { class: 'search-option__badge' }, item.badge)
      : item.meta
        ? h('span', { class: 'search-option__meta' }, item.meta)
        : null,
  );
}

function createEmptyResult(query) {
  return h(
    'div',
    { class: 'search-empty' },
    h('span', { class: 'search-empty__icon', 'aria-hidden': 'true' }, createIcon('search', 'icon icon--lg')),
    h('p', { class: 'search-empty__title' }, `No results for “${query.trim()}”`),
    h(
      'p',
      { class: 'search-empty__message' },
      'Try a customer, company or order number like NX-20482, or search for a page such as Reports.',
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'btn btn--secondary btn--sm',
        onclick: () => {
          input.value = '';
          input.focus();
          renderList();
        },
      },
      'Clear search',
    ),
  );
}

function setActive(index, { scroll = true } = {}) {
  const options = [...resultsHost.querySelectorAll('.search-option')];
  if (!options.length) {
    activeIndex = -1;
    input.removeAttribute('aria-activedescendant');
    return;
  }

  const next = ((index % options.length) + options.length) % options.length;
  options.forEach((option, optionIndex) => {
    option.setAttribute('aria-selected', String(optionIndex === next));
  });
  activeIndex = next;
  const active = options[next];
  input.setAttribute('aria-activedescendant', active.id);
  if (scroll) active.scrollIntoView({ block: 'nearest' });
}

function renderList() {
  const rawQuery = input.value;
  const defaultGroups = [
    {
      key: 'pages',
      label: 'Jump to a page',
      items: getIndex().filter((item) => item.group === 'pages' && item.route),
    },
    {
      key: 'reports',
      label: 'Reports',
      items: getIndex()
        .filter((item) => item.group === 'reports')
        .slice(0, 4),
    },
  ];

  currentGroups = buildGroups(rawQuery, defaultGroups);
  flatItems = currentGroups.flatMap((group) => group.items);
  activeIndex = -1;
  clearButton.hidden = rawQuery.length === 0;
  resultsHost.replaceChildren();

  if (currentGroups.length === 0) {
    resultsHost.removeAttribute('role');
    resultsHost.setAttribute('aria-live', 'polite');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    resultsHost.append(createEmptyResult(rawQuery));
    return;
  }

  resultsHost.setAttribute('role', 'listbox');
  resultsHost.removeAttribute('aria-live');
  input.setAttribute('aria-expanded', 'true');

  const fragment = document.createDocumentFragment();
  let runningIndex = 0;
  currentGroups.forEach((group) => {
    const labelId = `search-group-${group.key}`;
    const options = group.items.map((item) => {
      const option = createOption(item, runningIndex);
      runningIndex += 1;
      return option;
    });
    fragment.append(
      h(
        'div',
        { class: 'search-group', role: 'group', 'aria-labelledby': labelId },
        h('p', { class: 'search-group__label', id: labelId }, group.label),
        ...options,
      ),
    );
  });
  resultsHost.append(fragment);
  setActive(0, { scroll: false });
  resultsHost.scrollTop = 0;
}

function choose(index = activeIndex) {
  const item = flatItems[index];
  if (!item) return;
  dialog.close('selected');
  navigate(item.href);
}

function handleDialogKeydown(event) {
  if (event.isComposing) return;

  if (event.key === 'ArrowDown') {
    if (!flatItems.length) return;
    event.preventDefault();
    setActive(activeIndex + 1);
  } else if (event.key === 'ArrowUp') {
    if (!flatItems.length) return;
    event.preventDefault();
    setActive(activeIndex - 1);
  } else if (event.key === 'Enter') {
    if (!flatItems.length) return;
    event.preventDefault();
    choose(activeIndex);
  }
}

function createDialog() {
  input = h('input', {
    type: 'text',
    class: 'search-dialog__input',
    placeholder: 'Search pages, customers, orders, projects and reports…',
    role: 'combobox',
    'aria-expanded': 'true',
    'aria-controls': 'search-results',
    'aria-autocomplete': 'list',
    'aria-label': 'Search pages, customers, orders, projects and reports',
    autocomplete: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
    oninput: renderList,
  });

  clearButton = h(
    'button',
    {
      type: 'button',
      class: 'search-dialog__clear',
      'aria-label': 'Clear search',
      tabindex: '-1',
      hidden: true,
      onclick: () => {
        input.value = '';
        input.focus();
        renderList();
      },
    },
    createIcon('close', 'icon icon--xs'),
  );

  resultsHost = h('div', {
    class: 'search-dialog__results',
    id: 'search-results',
    role: 'listbox',
    'aria-label': 'Search results',
  });

  const element = h(
    'dialog',
    { class: 'dialog search-dialog', 'aria-labelledby': 'search-dialog-title' },
    h('h2', { class: 'sr-only', id: 'search-dialog-title' }, 'Search Nexus Dashboard'),
    h(
      'div',
      { class: 'search-dialog__field' },
      createIcon('search', 'icon search-dialog__icon'),
      input,
      clearButton,
      h('kbd', { class: 'kbd search-dialog__esc' }, 'Esc'),
    ),
    resultsHost,
    h(
      'div',
      { class: 'search-dialog__footer' },
      h(
        'span',
        { class: 'search-dialog__hint' },
        h('kbd', { class: 'kbd' }, '↑'),
        h('kbd', { class: 'kbd' }, '↓'),
        'Navigate',
      ),
      h(
        'span',
        { class: 'search-dialog__hint' },
        h('kbd', { class: 'kbd' }, 'Enter'),
        'Open',
      ),
      h(
        'span',
        { class: 'search-dialog__hint search-dialog__hint--end' },
        `${getIndex().length} items indexed`,
      ),
    ),
  );

  element.addEventListener('keydown', handleDialogKeydown);
  element.addEventListener('click', (event) => {
    if (event.target === element) element.close('dismiss');
  });

  return element;
}

function ensureDialog() {
  if (dialog) return;
  dialog = createDialog();
  document.body.append(dialog);
}

export function openSearch() {
  ensureDialog();
  if (dialog.open) {
    input.focus();
    input.select();
    return;
  }
  input.value = '';
  renderList();
  dialog.showModal();
  input.focus();
  resultsHost.scrollTop = 0;
}

export function initSearch() {
  if (initialized) return;
  initialized = true;

  const trigger = document.getElementById('search-trigger');
  const hint = document.getElementById('search-trigger-kbd');
  if (hint) hint.textContent = MOD_KEY === '⌘' ? '⌘ K' : 'Ctrl K';
  if (trigger) {
    trigger.setAttribute('aria-keyshortcuts', 'Control+K Meta+K');
    trigger.addEventListener('click', openSearch);
  }
}
