import { createIcon } from './icons.js';

const IS_MAC = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

/** Label for the primary modifier key on this platform. */
export const MOD_KEY = IS_MAC ? '⌘' : 'Ctrl';

const numberFormatter = new Intl.NumberFormat('en-US');
const currencyFormatters = new Map();

function currencyFormatter(decimals) {
  if (!currencyFormatters.has(decimals)) {
    currencyFormatters.set(
      decimals,
      new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }),
    );
  }
  return currencyFormatters.get(decimals);
}

const dateFormatters = {
  short: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  long: new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
  dayMonth: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }),
  monthYear: new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }),
  time: new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }),
};

function trimDecimal(text) {
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text;
}

/* --------------------------------------------------------------------------
   Numbers and dates
   -------------------------------------------------------------------------- */

export function formatCurrency(value, { decimals = 0 } = {}) {
  return currencyFormatter(decimals).format(value);
}

/** Compact currency for chart axes: 1284320 -> "$1.28M", 42000 -> "$42K". */
export function formatCompactCurrency(value) {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  if (absolute >= 1_000_000) return `${sign}$${trimDecimal((absolute / 1_000_000).toFixed(2))}M`;
  if (absolute >= 1_000) return `${sign}$${trimDecimal((absolute / 1_000).toFixed(0))}K`;
  return `${sign}$${trimDecimal(absolute.toFixed(0))}`;
}

export function formatNumber(value) {
  return numberFormatter.format(value);
}

export function formatCompactNumber(value) {
  const sign = value < 0 ? '-' : '';
  const absolute = Math.abs(value);
  if (absolute >= 1_000_000) return `${sign}${trimDecimal((absolute / 1_000_000).toFixed(1))}M`;
  if (absolute >= 1_000) return `${sign}${trimDecimal((absolute / 1_000).toFixed(1))}K`;
  return `${sign}${trimDecimal(absolute.toFixed(0))}`;
}

export function formatPercent(value, digits = 1) {
  return `${trimDecimal(value.toFixed(digits))}%`;
}

export function formatSignedPercent(value, digits = 1) {
  if (value === 0) return `0%`;
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toFixed(digits)}%`;
}

/** Date-only strings are parsed as local dates so the day never shifts. */
export function parseDate(value) {
  if (value instanceof Date) return value;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

export function formatDate(value, style = 'short') {
  return dateFormatters[style].format(parseDate(value));
}

export function formatDateTime(value) {
  const date = parseDate(value);
  return `${dateFormatters.short.format(date)} · ${dateFormatters.time.format(date)}`;
}

/** "just now", "12 min ago", "3 hours ago", "2 days ago", then a short date. */
export function formatRelativeTime(value, reference = new Date()) {
  const date = parseDate(value);
  const ref = parseDate(reference);
  const diffSeconds = Math.round((ref.getTime() - date.getTime()) / 1000);
  if (diffSeconds < 0) return formatDate(date, 'short');
  if (diffSeconds < 60) return 'just now';
  const minutes = Math.round(diffSeconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
  return formatDate(date, 'short');
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) return `${seconds}s`;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${remainder.toString().padStart(2, '0')}s`;
}

export function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  const letters = parts
    .slice(0, 2)
    .map((part) => part.replace(/[^\p{L}\p{N}]/gu, '').charAt(0))
    .join('');
  return (letters || '?').toUpperCase();
}

export function slugify(text) {
  return String(text)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** True for text-entry elements where single-key shortcuts must stay out of the way. */
export function isEditableTarget(target) {
  return (
    target instanceof Element &&
    Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'))
  );
}

/** Lowercase, accent-folded text used for search matching. */
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export function debounce(callback, delay = 150) {
  let timer = null;
  return (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => callback(...args), delay);
  };
}

export function isReducedMotion() {
  return (
    document.documentElement.dataset.motion === 'reduced' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/* --------------------------------------------------------------------------
   DOM helpers — text always goes through text nodes, never innerHTML
   -------------------------------------------------------------------------- */

function appendChildren(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

export function h(tag, props = null, ...children) {
  const element = document.createElement(tag);
  let deferredValue;

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === 'class') element.className = value;
      else if (key === 'dataset') Object.assign(element.dataset, value);
      else if (key === 'value') deferredValue = value;
      else if (key.startsWith('on') && typeof value === 'function') {
        element.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (value === true) element.setAttribute(key, '');
      else element.setAttribute(key, String(value));
    }
  }

  appendChildren(element, children);
  if (deferredValue !== undefined) element.value = deferredValue;
  return element;
}

/* --------------------------------------------------------------------------
   CSV export
   -------------------------------------------------------------------------- */

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** columns: [{ label, value?: (row) => unknown, key?: string }] */
export function toCSV(columns, rows) {
  const header = columns.map((column) => csvCell(column.label)).join(',');
  const body = rows.map((row) =>
    columns
      .map((column) => csvCell(typeof column.value === 'function' ? column.value(row) : row[column.key]))
      .join(','),
  );
  return [header, ...body].join('\r\n');
}

export function downloadCSV(filename, columns, rows) {
  const name = filename.toLowerCase().endsWith('.csv') ? filename : `${filename}.csv`;
  const blob = new Blob([`\uFEFF${toCSV(columns, rows)}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = h('a', { href: url, download: name, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return name;
}

/* --------------------------------------------------------------------------
   Toasts
   -------------------------------------------------------------------------- */

const TOAST_ICONS = {
  success: 'check-circle',
  info: 'info',
  warning: 'alert',
  error: 'alert',
};

export function showToast(message, { type = 'success', duration = 3600 } = {}) {
  const region = document.getElementById('toast-region');
  if (!region) return () => {};

  while (region.children.length >= 3) region.firstElementChild.remove();

  let removeTimer = null;
  const dismiss = () => {
    window.clearTimeout(removeTimer);
    if (!toast.isConnected || toast.classList.contains('is-leaving')) return;
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 180);
  };

  const toast = h(
    'div',
    { class: 'toast', dataset: { type } },
    createIcon(TOAST_ICONS[type] ?? 'info', 'icon toast__icon'),
    h('p', { class: 'toast__message' }, message),
    h(
      'button',
      { type: 'button', class: 'toast__close', 'aria-label': 'Dismiss message', onclick: dismiss },
      createIcon('close', 'icon icon--xs'),
    ),
  );

  region.append(toast);
  removeTimer = window.setTimeout(dismiss, duration);
  return dismiss;
}
