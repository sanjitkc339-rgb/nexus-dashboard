import { createIcon } from './icons.js';
import { clamp, formatSignedPercent, getInitials, h } from './utils.js';

const STATUS_TONES = {
  Paid: 'success',
  Active: 'success',
  Completed: 'success',
  Pending: 'warning',
  'At risk': 'warning',
  'Past due': 'warning',
  Trial: 'info',
  Planned: 'neutral',
  Planning: 'neutral',
  Refunded: 'neutral',
  Failed: 'danger',
  Churned: 'danger',
};

export function createAvatar({ initials, name, tone = 'violet', size = 'md' }) {
  return h(
    'span',
    { class: 'avatar', dataset: { tone, size }, 'aria-hidden': 'true' },
    initials || getInitials(name),
  );
}

/** Trend pill: a signed percentage where positive is good unless `invert` is set. */
export function createDeltaPill(change, { precision = 1, invert = false, label } = {}) {
  const value = Number(change) || 0;
  const direction = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  const favorable = invert ? value < 0 : value > 0;
  const tone = direction === 'flat' ? 'flat' : favorable ? 'up' : 'down';
  return h(
    'span',
    { class: `delta delta--${tone}`, title: label },
    direction === 'flat'
      ? null
      : createIcon(direction === 'up' ? 'arrow-up-right' : 'arrow-down-right', 'icon'),
    formatSignedPercent(value, precision),
  );
}

export function createBadge(label, tone = 'neutral', { dot = false } = {}) {
  return h(
    'span',
    { class: 'badge', dataset: { tone } },
    dot ? h('span', { class: 'badge__dot', 'aria-hidden': 'true' }) : null,
    label,
  );
}

export function createStatusBadge(label) {
  return createBadge(label, STATUS_TONES[label] ?? 'neutral', { dot: true });
}

export function createProgressBar({ value, label, tone = 'accent' }) {
  const safeValue = clamp(Number(value) || 0, 0, 100);
  const fill = h('span', { class: 'progress__fill', dataset: { tone } });
  fill.style.width = `${safeValue}%`;

  return h(
    'div',
    {
      class: 'progress',
      role: 'progressbar',
      'aria-label': label,
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': String(Math.round(safeValue)),
    },
    fill,
  );
}

export function createPageIntro({ description, actions = [] }) {
  const actionList = actions.filter(Boolean);
  return h(
    'div',
    { class: 'page-intro' },
    h('p', { class: 'page-intro__text' }, description),
    actionList.length
      ? h('div', { class: 'page-intro__actions' }, ...actionList)
      : null,
  );
}

export function createSectionHeader({ title, subtitle = '', actions = [], level = 2, id }) {
  const headingLevel = clamp(Number(level) || 2, 2, 4);
  const actionList = actions.filter(Boolean);

  return h(
    'div',
    { class: 'section-header' },
    h(
      'div',
      { class: 'section-header__text' },
      h(`h${headingLevel}`, { class: 'section-header__title', id }, title),
      subtitle ? h('p', { class: 'section-header__subtitle' }, subtitle) : null,
    ),
    actionList.length
      ? h('div', { class: 'section-header__actions' }, ...actionList)
      : null,
  );
}

export function createEmptyState({ icon = 'inbox', title, message, action = null }) {
  return h(
    'div',
    { class: 'empty-state' },
    h('span', { class: 'empty-state__icon' }, createIcon(icon, 'icon icon--lg')),
    h('h3', { class: 'empty-state__title' }, title),
    message ? h('p', { class: 'empty-state__message' }, message) : null,
    action ? h('div', { class: 'empty-state__action' }, action) : null,
  );
}
