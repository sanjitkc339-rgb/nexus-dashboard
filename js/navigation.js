import { createIcon } from './icons.js';
import { storage } from './storage.js';

export const ROUTES = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'Overview',
    section: 'Workspace',
    group: 'workspace',
    icon: 'overview',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    title: 'Analytics',
    section: 'Workspace',
    group: 'workspace',
    icon: 'analytics',
  },
  {
    id: 'customers',
    label: 'Customers',
    title: 'Customers',
    section: 'Workspace',
    group: 'workspace',
    icon: 'customers',
  },
  {
    id: 'reports',
    label: 'Reports',
    title: 'Reports',
    section: 'Workspace',
    group: 'workspace',
    icon: 'reports',
  },
  {
    id: 'projects',
    label: 'Projects',
    title: 'Projects',
    section: 'Workspace',
    group: 'workspace',
    icon: 'projects',
  },
  {
    id: 'settings',
    label: 'Settings',
    title: 'Settings',
    section: 'Workspace',
    group: 'manage',
    icon: 'settings',
  },
];

const SIDEBAR_KEY = 'sidebar-collapsed';
const DESKTOP_QUERY = '(min-width: 1024px)';

const pageRenderers = new Map();
let elements = {};
let activeCleanup = null;
let currentRoute = null;
let onRouteChangeCallback = null;
let drawerOpen = false;
let initialized = false;

/* --------------------------------------------------------------------------
   Routing
   -------------------------------------------------------------------------- */

export function registerPage(id, renderer) {
  pageRenderers.set(id, renderer);
}

export function getRouteMeta(id) {
  return ROUTES.find((route) => route.id === id) ?? null;
}

export function buildHash(path, query = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, value);
  });
  const search = params.toString();
  return `#/${path}${search ? `?${search}` : ''}`;
}

export function navigate(target, { replace = false } = {}) {
  const hash = target.startsWith('#') ? target : buildHash(target.replace(/^\/+/, ''));
  if (hash === window.location.hash) return;

  if (replace) {
    window.history.replaceState(null, '', hash);
    renderRoute();
  } else {
    window.location.hash = hash;
  }
}

export function getCurrentRoute() {
  return currentRoute;
}

function parseHash() {
  const clean = window.location.hash.replace(/^#\/?/, '');
  const [rawPath, rawQuery = ''] = clean.split('?');
  const path = rawPath.replace(/\/+$/, '').toLowerCase() || 'overview';
  const query = Object.fromEntries(new URLSearchParams(rawQuery));
  return { path, query };
}

function renderRoute({ initial = false } = {}) {
  if (!initialized) return;

  closeDrawer({ restoreFocus: false });
  hideRailTooltip();

  const { path, query } = parseHash();
  const meta = getRouteMeta(path);
  const pageId = meta ? meta.id : 'not-found';

  if (typeof activeCleanup === 'function') {
    try {
      activeCleanup();
    } catch (error) {
      console.error('Page cleanup failed:', error);
    }
  }
  activeCleanup = null;
  currentRoute = { id: pageId, meta, query, path };

  updateActiveNav(meta?.id ?? null);
  updateHeader(meta);

  const view = document.createElement('div');
  view.className = 'page-view';
  elements.root.replaceChildren(view);

  const renderer = pageRenderers.get(pageId);
  try {
    if (renderer) {
      const cleanup = renderer({ root: view, route: meta, query, path });
      if (typeof cleanup === 'function') activeCleanup = cleanup;
    } else {
      renderFallback(view, meta);
    }
  } catch (error) {
    console.error(`Failed to render the "${pageId}" view:`, error);
    renderRouteError(view);
  }

  onRouteChangeCallback?.(currentRoute);

  if (!initial) {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    elements.main.focus({ preventScroll: true });
  }

  scrollToRequestedSection(query, initial);
}

function scrollToRequestedSection(query, initial) {
  if (!query.section) return;

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      const target = elements.root.querySelector(
        `[data-section="${CSS.escape(query.section)}"]`,
      );
      if (!target) return;

      const reduceMotion = document.documentElement.dataset.motion === 'reduced';
      target.scrollIntoView({
        behavior: reduceMotion || initial ? 'auto' : 'smooth',
        block: 'start',
      });
      target.classList.add('is-highlighted');
      window.setTimeout(() => target.classList.remove('is-highlighted'), 1800);
    });
  });
}

/* --------------------------------------------------------------------------
   Sidebar
   -------------------------------------------------------------------------- */

function renderSidebar() {
  ROUTES.forEach((route) => {
    const list = elements.navLists[route.group];
    if (!list) return;

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.className = 'nav-link';
    link.href = buildHash(route.id);
    link.dataset.route = route.id;
    link.dataset.tooltip = route.label;

    const label = document.createElement('span');
    label.className = 'nav-link__text';
    label.textContent = route.label;

    link.append(createIcon(route.icon, 'icon nav-link__icon'), label);
    item.append(link);
    list.append(item);
  });

  bindTooltips();
}

function updateActiveNav(activeId) {
  elements.sidebar.querySelectorAll('.nav-link').forEach((link) => {
    if (link.dataset.route === activeId) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

function updateHeader(meta) {
  const title = meta ? meta.title : 'Page not found';
  const section = meta ? meta.section : 'Workspace';

  elements.title.textContent = title;
  document.title = `${title} · Nexus Dashboard`;

  const sectionItem = document.createElement('li');
  sectionItem.className = 'breadcrumbs__item';
  sectionItem.textContent = section;

  const separator = document.createElement('li');
  separator.className = 'breadcrumbs__sep';
  separator.setAttribute('aria-hidden', 'true');
  separator.textContent = '/';

  const currentItem = document.createElement('li');
  currentItem.className = 'breadcrumbs__item breadcrumbs__item--current';
  currentItem.setAttribute('aria-current', 'page');
  currentItem.textContent = title;

  elements.breadcrumbs.replaceChildren(sectionItem, separator, currentItem);
}

function renderFallback(view, meta) {
  const card = document.createElement('section');
  card.className = 'panel fallback-card';

  const icon = createIcon(meta ? meta.icon : 'info', 'icon icon--lg');
  const heading = document.createElement('h2');
  heading.textContent = meta ? `${meta.title} is on its way` : 'Page not found';
  const copy = document.createElement('p');
  copy.textContent = meta
    ? 'This part of the workspace is still being wired up.'
    : 'The page you are looking for does not exist in this workspace.';

  card.append(icon, heading, copy);

  if (!meta) {
    const link = document.createElement('a');
    link.className = 'btn btn--secondary';
    link.href = buildHash('overview');
    link.textContent = 'Back to overview';
    card.append(link);
  }

  view.append(card);
}

function renderRouteError(view) {
  const card = document.createElement('section');
  card.className = 'panel fallback-card';

  const heading = document.createElement('h2');
  heading.textContent = 'This view could not be loaded';
  const copy = document.createElement('p');
  copy.textContent = 'Something unexpected interrupted the page. Reloading usually fixes it.';

  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'btn btn--secondary';
  retry.textContent = 'Reload workspace';
  retry.addEventListener('click', () => window.location.reload());

  card.append(heading, copy, retry);
  view.append(card);
}

/* --------------------------------------------------------------------------
   Collapse + mobile drawer
   -------------------------------------------------------------------------- */

function isDesktop() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function isCollapsed() {
  return document.documentElement.dataset.sidebar === 'collapsed';
}

function setCollapsed(collapsed, { persist = true } = {}) {
  document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'expanded';
  if (persist) storage.set(SIDEBAR_KEY, collapsed);
  hideRailTooltip();
  syncToggleButton();
}

function syncToggleButton() {
  if (!elements.toggle) return;

  if (isDesktop()) {
    const collapsed = isCollapsed();
    elements.toggle.setAttribute('aria-expanded', String(!collapsed));
    elements.toggle.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    elements.toggle.replaceChildren(createIcon('panel-left', 'icon'));
  } else {
    elements.toggle.setAttribute('aria-expanded', String(drawerOpen));
    elements.toggle.setAttribute('aria-label', drawerOpen ? 'Close navigation' : 'Open navigation');
    elements.toggle.replaceChildren(createIcon(drawerOpen ? 'close' : 'menu', 'icon'));
  }
}

function openDrawer() {
  if (isDesktop() || drawerOpen) return;

  drawerOpen = true;
  elements.appShell.classList.add('is-drawer-open');
  document.body.classList.add('is-locked');
  elements.sidebar.inert = false;
  elements.appMain.inert = true;
  syncToggleButton();

  window.requestAnimationFrame(() => {
    const target =
      elements.sidebar.querySelector('.nav-link[aria-current="page"]') ??
      elements.sidebar.querySelector('.nav-link');
    target?.focus({ preventScroll: true });
  });
}

function closeDrawer({ restoreFocus = true } = {}) {
  if (!drawerOpen) return;

  drawerOpen = false;
  elements.appShell.classList.remove('is-drawer-open');
  document.body.classList.remove('is-locked');
  elements.sidebar.inert = !isDesktop();
  elements.appMain.inert = false;
  syncToggleButton();

  if (restoreFocus) elements.toggle.focus({ preventScroll: true });
}

export function toggleSidebar() {
  if (isDesktop()) {
    setCollapsed(!isCollapsed());
  } else if (drawerOpen) {
    closeDrawer();
  } else {
    openDrawer();
  }
}

function handleViewportChange() {
  closeDrawer({ restoreFocus: false });
  elements.sidebar.inert = !isDesktop();
  elements.appMain.inert = false;
  hideRailTooltip();
  syncToggleButton();
}

/* --------------------------------------------------------------------------
   Rail tooltips (only while the sidebar is collapsed on desktop)
   -------------------------------------------------------------------------- */

function showRailTooltip(eventTarget) {
  if (!isDesktop() || !isCollapsed() || !(eventTarget instanceof Element)) return;
  const host = eventTarget.closest('[data-tooltip]');
  if (!host || !elements.sidebar.contains(host)) return;

  hideRailTooltip();
  const rect = host.getBoundingClientRect();
  elements.tooltip.textContent = host.dataset.tooltip;
  elements.tooltip.style.top = `${Math.round(rect.top + rect.height / 2)}px`;
  elements.tooltip.style.left = `${Math.round(rect.right + 14)}px`;
  elements.tooltip.hidden = false;
}

function hideRailTooltip() {
  if (elements.tooltip) elements.tooltip.hidden = true;
}

function bindTooltips() {
  const { sidebar } = elements;

  sidebar.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    showRailTooltip(event.target);
  });

  sidebar.addEventListener('pointerout', (event) => {
    const from = event.target instanceof Element ? event.target.closest('[data-tooltip]') : null;
    const to =
      event.relatedTarget instanceof Element
        ? event.relatedTarget.closest('[data-tooltip]')
        : null;
    if (from && from !== to) hideRailTooltip();
  });

  sidebar.addEventListener('focusin', (event) => showRailTooltip(event.target));
  sidebar.addEventListener('focusout', () => hideRailTooltip());
}

/* --------------------------------------------------------------------------
   Initialization
   -------------------------------------------------------------------------- */

export function initNavigation({ onRouteChange } = {}) {
  if (initialized) return;

  const navLists = {
    workspace: document.getElementById('nav-list-workspace'),
    manage: document.getElementById('nav-list-manage'),
  };

  elements = {
    appShell: document.getElementById('app'),
    sidebar: document.getElementById('sidebar'),
    appMain: document.getElementById('app-main'),
    scrim: document.getElementById('sidebar-scrim'),
    toggle: document.getElementById('sidebar-toggle'),
    closeButton: document.getElementById('sidebar-close'),
    navLists,
    root: document.getElementById('page-root'),
    title: document.getElementById('page-title'),
    breadcrumbs: document.getElementById('breadcrumbs'),
    main: document.getElementById('main-content'),
    tooltip: document.getElementById('rail-tooltip'),
  };

  initialized = true;
  onRouteChangeCallback = onRouteChange ?? null;

  renderSidebar();
  setCollapsed(storage.get(SIDEBAR_KEY, false) === true, { persist: false });
  elements.sidebar.inert = !isDesktop();
  syncToggleButton();

  elements.toggle.addEventListener('click', toggleSidebar);
  elements.closeButton.addEventListener('click', () => closeDrawer());
  elements.scrim.addEventListener('click', () => closeDrawer());

  elements.sidebar.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest('.nav-link, .brand') && !isDesktop()) {
      closeDrawer({ restoreFocus: false });
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && drawerOpen) {
      event.preventDefault();
      closeDrawer();
    }
  });

  window.matchMedia(DESKTOP_QUERY).addEventListener('change', handleViewportChange);
  window.addEventListener('hashchange', () => renderRoute());

  if (!window.location.hash) {
    window.history.replaceState(null, '', buildHash('overview'));
  }

  renderRoute({ initial: true });
}
