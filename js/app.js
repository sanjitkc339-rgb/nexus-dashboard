import { API_EVENT, getApiInfo, initApi } from './api.js';
import { createIcon } from './icons.js';
import { initNavigation, registerPage } from './navigation.js';
import { initNotifications } from './notifications.js';
import { renderAnalytics } from './pages/analytics.js';
import { renderCustomers } from './pages/customers.js';
import { renderOverview } from './pages/overview.js';
import { renderProjects } from './pages/projects.js';
import { renderReports } from './pages/reports.js';
import { renderSettings } from './pages/settings.js';
import { initProfileMenu } from './profile-menu.js';
import { initSearch } from './search.js';
import { applyAppearance } from './settings.js';
import { initShortcuts } from './shortcuts.js';
import { hydrateFromServer, initServerSync } from './sync.js';
import { initTheme, THEME_EVENT, toggleTheme } from './theme.js';

function initHeaderThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;

  const sync = () => {
    const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    button.replaceChildren(createIcon(nextTheme === 'light' ? 'sun' : 'moon', 'icon'));
    button.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
  };

  button.addEventListener('click', toggleTheme);
  document.addEventListener(THEME_EVENT, sync);
  sync();
}

/** Footer status makes it clear whether changes are syncing to a backend or stay on this device. */
function initSystemStatus() {
  const label = document.getElementById('system-status');
  if (!label) return;

  const sync = () => {
    const { checked, available } = getApiInfo();
    if (!checked) {
      label.textContent = 'All systems operational';
    } else if (available) {
      label.textContent = 'All systems operational · Server sync on';
    } else {
      label.textContent = 'Frontend-only mode · Saved on this device';
    }
  };

  document.addEventListener(API_EVENT, sync);
  sync();
}

function renderNotFound({ root }) {
  const card = document.createElement('section');
  card.className = 'panel fallback-card';

  const code = document.createElement('p');
  code.className = 'fallback-card__code';
  code.textContent = 'Error 404';

  const heading = document.createElement('h2');
  heading.textContent = 'We couldn’t find that page';

  const copy = document.createElement('p');
  copy.textContent =
    'The address may be mistyped, or the page may have moved. Head back to the overview to keep exploring the workspace.';

  const link = document.createElement('a');
  link.className = 'btn btn--primary';
  link.href = '#/overview';
  link.textContent = 'Back to overview';

  card.append(code, heading, copy, link);
  root.append(card);
}

async function boot() {
  initTheme();
  applyAppearance();

  // Talk to the backend first (when there is one) so saved settings and read
  // notifications are in place before the header, menu and pages render.
  await initApi();
  await hydrateFromServer();
  applyAppearance();

  initHeaderThemeToggle();
  initSystemStatus();
  registerPage('overview', renderOverview);
  registerPage('analytics', renderAnalytics);
  registerPage('customers', renderCustomers);
  registerPage('reports', renderReports);
  registerPage('projects', renderProjects);
  registerPage('settings', renderSettings);
  registerPage('not-found', renderNotFound);
  initServerSync();
  initNavigation();
  initSearch();
  initShortcuts();
  initNotifications();
  initProfileMenu();
}

boot();
