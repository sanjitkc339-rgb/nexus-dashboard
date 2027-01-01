import { notifications } from './data.js';
import { createIcon } from './icons.js';
import { buildHash, navigate } from './navigation.js';
import { storage } from './storage.js';
import { createEmptyState } from './ui.js';
import { h } from './utils.js';

export const READ_NOTIFICATIONS_KEY = 'read-notifications';
export const NOTIFICATIONS_EVENT = 'nexus:notificationschange';

let wrapper = null;
let trigger = null;
let badge = null;
let panel = null;
let listHost = null;
let titleCount = null;
let markAllButton = null;
let liveRegion = null;
let tabButtons = [];
let filter = 'all';
let open = false;
let initialized = false;
const readIds = new Set();

function loadReadState() {
  const stored = storage.get(READ_NOTIFICATIONS_KEY, []);
  readIds.clear();
  if (Array.isArray(stored)) {
    stored.forEach((id) => {
      if (typeof id === 'string' && id.trim()) readIds.add(id);
    });
  }
}

function persistReadState() {
  storage.set(READ_NOTIFICATIONS_KEY, [...readIds]);
  document.dispatchEvent(
    new CustomEvent(NOTIFICATIONS_EVENT, {
      detail: { unread: notifications.filter(isUnread).length, read: [...readIds] },
    }),
  );
}

function isUnread(notification) {
  return notification.read !== true && !readIds.has(notification.id);
}

function getUnreadCount() {
  return notifications.filter(isUnread).length;
}

function focusAfterRender(id, selector) {
  const item = id ? panel.querySelector(`.notif-item[data-id="${id}"] ${selector}`) : null;
  const target =
    item ??
    panel.querySelector('.notif-item__main') ??
    tabButtons.find((button) => button.dataset.filter === filter);
  (target ?? panel).focus({ preventScroll: true });
}

function markRead(id, { announce = true } = {}) {
  if (readIds.has(id)) return;
  readIds.add(id);
  persistReadState();
  render();
  if (announce) {
    liveRegion.textContent = 'Notification marked as read.';
    focusAfterRender(id, '.notif-item__main');
  }
}

function markAllRead() {
  const unread = notifications.filter(isUnread);
  if (!unread.length) return;
  unread.forEach((notification) => readIds.add(notification.id));
  persistReadState();
  render();
  liveRegion.textContent =
    unread.length === 1 ? '1 notification marked as read.' : `All ${unread.length} notifications marked as read.`;
  // The clicked button just disabled itself, and the unread tab may now be empty,
  // so move focus to the first remaining item or the active filter tab.
  focusAfterRender(null, null);
}

/** Where a notification leads, translating settings' focus param into a section anchor. */
export function getNotificationHref(notification) {
  if (!notification.route) return null;
  const query = { ...(notification.query ?? {}) };
  if (notification.section) query.section = notification.section;
  if (notification.route === 'settings' && query.focus && !query.section) {
    query.section = query.focus;
    delete query.focus;
  }
  return buildHash(notification.route, query);
}

function buildItem(notification) {
  const unread = isUnread(notification);
  const href = getNotificationHref(notification);

  const content = [
    h(
      'span',
      { class: 'notif-item__icon', dataset: { tone: notification.tone ?? 'accent' }, 'aria-hidden': 'true' },
      createIcon(notification.icon, 'icon'),
    ),
    h(
      'span',
      { class: 'notif-item__content' },
      h(
        'span',
        { class: 'notif-item__title' },
        unread ? h('span', { class: 'notif-item__dot', 'aria-hidden': 'true' }) : null,
        unread ? h('span', { class: 'sr-only' }, 'Unread: ') : null,
        notification.title,
      ),
      h('span', { class: 'notif-item__body' }, notification.body),
      h('span', { class: 'notif-item__time' }, notification.time),
    ),
  ];

  const main = href
    ? h(
        'button',
        {
          type: 'button',
          class: 'notif-item__main',
          onclick: () => {
            markRead(notification.id, { announce: false });
            closePanel();
            navigate(href);
          },
        },
        ...content,
      )
    : h('div', { class: 'notif-item__main notif-item__main--static' }, ...content);

  return h(
    'li',
    { class: 'notif-item', dataset: { unread: String(unread), id: notification.id, type: notification.type } },
    main,
    unread
      ? h(
          'button',
          {
            type: 'button',
            class: 'notif-item__check',
            'aria-label': `Mark “${notification.title}” as read`,
            title: 'Mark as read',
            onclick: (event) => {
              event.stopPropagation();
              markRead(notification.id);
            },
          },
          createIcon('check', 'icon icon--xs'),
        )
      : null,
  );
}

function render() {
  if (!panel) return;

  const unreadCount = getUnreadCount();
  const visible = notifications.filter((notification) => filter === 'all' || isUnread(notification));

  // Header badge and trigger label
  badge.hidden = unreadCount === 0;
  badge.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
  trigger.setAttribute(
    'aria-label',
    unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications, none unread',
  );

  // Panel header
  titleCount.textContent = unreadCount ? `${unreadCount} unread` : 'All caught up';
  markAllButton.disabled = unreadCount === 0;

  tabButtons.forEach((button) => {
    const isActive = button.dataset.filter === filter;
    button.setAttribute('aria-pressed', String(isActive));
    button.querySelector('.notif-tab__count').textContent = String(
      button.dataset.filter === 'unread' ? unreadCount : notifications.length,
    );
  });

  // List
  if (!visible.length) {
    listHost.replaceChildren(
      h(
        'div',
        { class: 'notif-empty' },
        createEmptyState({
          icon: 'check-circle',
          title: 'You’re all caught up',
          message: 'New alerts about payments, customers and projects will appear here.',
        }),
      ),
    );
    return;
  }

  listHost.replaceChildren(
    h('ul', { class: 'notif-list' }, ...visible.map(buildItem)),
  );
}

function createPanel() {
  tabButtons = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
  ].map((tab) =>
    h(
      'button',
      {
        type: 'button',
        class: 'notif-tab',
        dataset: { filter: tab.value },
        'aria-pressed': String(filter === tab.value),
        onclick: () => {
          filter = tab.value;
          render();
        },
      },
      tab.label,
      h('span', { class: 'notif-tab__count' }, '0'),
    ),
  );

  titleCount = h('span', { class: 'notif-panel__count' });
  markAllButton = h(
    'button',
    {
      type: 'button',
      class: 'btn btn--ghost btn--sm notif-panel__mark-all',
      onclick: markAllRead,
    },
    createIcon('check', 'icon'),
    'Mark all read',
  );
  listHost = h('div', { class: 'notif-list-host' });
  liveRegion = h('p', { class: 'sr-only', 'aria-live': 'polite' });

  panel.replaceChildren(
    h(
      'div',
      { class: 'notif-panel__head' },
      h(
        'div',
        { class: 'notif-panel__heading' },
        h('h2', { class: 'notif-panel__title', id: 'notif-panel-title' }, 'Notifications'),
        titleCount,
      ),
      markAllButton,
    ),
    h(
      'div',
      { class: 'notif-tabs', role: 'group', 'aria-label': 'Filter notifications' },
      ...tabButtons,
    ),
    listHost,
    h(
      'div',
      { class: 'notif-panel__foot' },
      h(
        'a',
        {
          class: 'notif-panel__settings',
          href: buildHash('settings', { section: 'notifications' }),
          onclick: () => closePanel(),
        },
        createIcon('settings', 'icon'),
        'Notification settings',
      ),
    ),
    liveRegion,
  );
}

function openPanel() {
  if (open) return;
  open = true;
  panel.hidden = false;
  wrapper.classList.add('is-open');
  trigger.setAttribute('aria-expanded', 'true');
  render();
  const activeTab = tabButtons.find((button) => button.dataset.filter === filter) ?? tabButtons[0];
  window.requestAnimationFrame(() => activeTab?.focus({ preventScroll: true }));
}

function closePanel({ restoreFocus = false } = {}) {
  if (!open) return;
  open = false;
  panel.hidden = true;
  wrapper.classList.remove('is-open');
  trigger.setAttribute('aria-expanded', 'false');
  if (restoreFocus) trigger.focus({ preventScroll: true });
}

function handleKeydown(event) {
  if (event.key === 'Escape' && open) {
    event.preventDefault();
    event.stopPropagation();
    closePanel({ restoreFocus: true });
  }
}

export function initNotifications() {
  if (initialized) return;
  initialized = true;

  wrapper = document.getElementById('notifications');
  trigger = document.getElementById('notifications-trigger');
  badge = document.getElementById('notifications-badge');
  panel = document.getElementById('notifications-panel');
  if (!wrapper || !trigger || !badge || !panel) return;

  loadReadState();
  createPanel();
  render();

  trigger.addEventListener('click', () => {
    if (open) closePanel();
    else openPanel();
  });

  wrapper.addEventListener('keydown', handleKeydown);

  document.addEventListener('pointerdown', (event) => {
    if (open && event.target instanceof Node && !wrapper.contains(event.target)) {
      closePanel();
    }
  });

  window.addEventListener('hashchange', () => closePanel());
  window.addEventListener('storage', (event) => {
    if (event.key && !event.key.endsWith(READ_NOTIFICATIONS_KEY)) return;
    loadReadState();
    render();
  });
}
