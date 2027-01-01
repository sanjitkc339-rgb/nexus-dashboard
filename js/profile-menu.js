import { confirmDialog } from './confirm.js';
import { createIcon } from './icons.js';
import { buildHash, navigate } from './navigation.js';
import { getSettings, SETTINGS_EVENT } from './settings.js';
import { openShortcutsDialog } from './shortcuts.js';
import { storage } from './storage.js';
import { clearRemoteState } from './sync.js';
import { THEME_EVENT, toggleTheme } from './theme.js';
import { createAvatar } from './ui.js';
import { getInitials, h } from './utils.js';

let wrapper = null;
let trigger = null;
let menu = null;
let menuOpen = false;
let initialized = false;

const refs = {};

function createMenuItem({ icon, label, hint, danger = false, onSelect }) {
  return h(
    'button',
    {
      type: 'button',
      class: `menu__item${danger ? ' menu__item--danger' : ''}`,
      role: 'menuitem',
      tabindex: '-1',
      onclick: onSelect,
    },
    h('span', { class: 'menu__icon', 'aria-hidden': 'true' }, createIcon(icon, 'icon')),
    h('span', { class: 'menu__item-label' }, label),
    hint ? h('kbd', { class: 'kbd menu__hint' }, hint) : null,
  );
}

function syncProfile() {
  const { profile } = getSettings();
  const initials = getInitials(profile.name) || 'AM';

  refs.triggerAvatar.textContent = initials;
  refs.triggerName.textContent = profile.name;
  refs.triggerRole.textContent = profile.role;
  trigger.setAttribute(
    'aria-label',
    `Account menu for ${profile.name}, ${profile.role}`,
  );
  refs.menuAvatar.replaceChildren(
    createAvatar({ initials, name: profile.name, tone: 'violet', size: 'lg' }),
  );
  refs.menuName.textContent = profile.name;
  refs.menuEmail.textContent = profile.email;
}

function syncTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  refs.themeLabel.textContent = `Switch to ${next} theme`;
  refs.themeIcon.replaceChildren(createIcon(next === 'light' ? 'sun' : 'moon', 'icon'));
}

async function resetWorkspace() {
  closeMenu({ restoreFocus: true });
  const confirmed = await confirmDialog({
    title: 'Reset workspace data?',
    message:
      'This clears your saved preferences, theme, notifications and settings, then reloads Nexus Dashboard with the original demo data.',
    confirmLabel: 'Reset and reload',
    icon: 'reset',
  });
  if (!confirmed) return;

  storage.clear();
  await clearRemoteState();
  window.location.reload();
}

function buildMenu() {
  refs.menuAvatar = h('span', { class: 'menu__avatar' });
  refs.menuName = h('p', { class: 'menu__name' });
  refs.menuEmail = h('p', { class: 'menu__email' });

  refs.themeIcon = h('span', { class: 'menu__icon', 'aria-hidden': 'true' });
  refs.themeLabel = h('span', { class: 'menu__item-label' });
  const themeItem = h(
    'button',
    {
      type: 'button',
      class: 'menu__item',
      role: 'menuitem',
      tabindex: '-1',
      onclick: () => {
        closeMenu();
        toggleTheme();
      },
    },
    refs.themeIcon,
    refs.themeLabel,
    h('kbd', { class: 'kbd menu__hint' }, 'T'),
  );

  menu.replaceChildren(
    h(
      'div',
      { class: 'menu__header' },
      refs.menuAvatar,
      h('div', { class: 'menu__identity' }, refs.menuName, refs.menuEmail),
    ),
    h('div', { class: 'menu__separator', role: 'separator' }),
    createMenuItem({
      icon: 'user',
      label: 'Profile settings',
      onSelect: () => {
        closeMenu();
        navigate(buildHash('settings'));
      },
    }),
    createMenuItem({
      icon: 'bell',
      label: 'Notification settings',
      onSelect: () => {
        closeMenu();
        navigate(buildHash('settings', { section: 'notifications' }));
      },
    }),
    createMenuItem({
      icon: 'keyboard',
      label: 'Keyboard shortcuts',
      hint: '?',
      onSelect: () => {
        closeMenu({ restoreFocus: true });
        openShortcutsDialog();
      },
    }),
    themeItem,
    h('div', { class: 'menu__separator', role: 'separator' }),
    createMenuItem({
      icon: 'reset',
      label: 'Reset workspace data',
      danger: true,
      onSelect: resetWorkspace,
    }),
  );
}

function openMenu() {
  if (menuOpen) return;
  menuOpen = true;
  menu.hidden = false;
  wrapper.classList.add('is-open');
  trigger.setAttribute('aria-expanded', 'true');
  syncTheme();
  window.requestAnimationFrame(() => {
    menu.querySelector('[role="menuitem"]')?.focus();
  });
}

function closeMenu({ restoreFocus = false } = {}) {
  if (!menuOpen) return;
  menuOpen = false;
  menu.hidden = true;
  wrapper.classList.remove('is-open');
  trigger.setAttribute('aria-expanded', 'false');
  if (restoreFocus) trigger.focus();
}

function handleMenuKeydown(event) {
  const items = [...menu.querySelectorAll('[role="menuitem"]')];
  const index = items.indexOf(document.activeElement);

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    items[(index + 1) % items.length]?.focus();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    items[(index - 1 + items.length) % items.length]?.focus();
  } else if (event.key === 'Home') {
    event.preventDefault();
    items[0]?.focus();
  } else if (event.key === 'End') {
    event.preventDefault();
    items[items.length - 1]?.focus();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeMenu({ restoreFocus: true });
  } else if (event.key === 'Tab') {
    closeMenu();
  }
}

export function initProfileMenu() {
  if (initialized) return;
  initialized = true;

  wrapper = document.getElementById('profile');
  trigger = document.getElementById('profile-trigger');
  menu = document.getElementById('profile-menu');
  if (!wrapper || !trigger || !menu) return;

  refs.triggerAvatar = document.getElementById('profile-avatar');
  refs.triggerName = document.getElementById('profile-name');
  refs.triggerRole = document.getElementById('profile-role');

  buildMenu();
  syncProfile();
  syncTheme();

  trigger.addEventListener('click', () => {
    if (menuOpen) closeMenu();
    else openMenu();
  });

  menu.addEventListener('keydown', handleMenuKeydown);

  document.addEventListener('pointerdown', (event) => {
    if (menuOpen && event.target instanceof Node && !wrapper.contains(event.target)) {
      closeMenu();
    }
  });

  window.addEventListener('hashchange', () => closeMenu());
  document.addEventListener(SETTINGS_EVENT, syncProfile);
  document.addEventListener(THEME_EVENT, syncTheme);
}
