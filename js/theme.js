import { storage } from './storage.js';

export const THEME_KEY = 'theme';
export const THEME_EVENT = 'nexus:themechange';
export const THEME_PREFERENCES = ['light', 'dark', 'system'];

const THEME_COLORS = { light: '#f5f6f9', dark: '#08090d' };
const systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
let preference = 'system';

function isPreference(value) {
  return THEME_PREFERENCES.includes(value);
}

function resolve(preferenceValue) {
  if (preferenceValue === 'system') return systemQuery.matches ? 'dark' : 'light';
  return preferenceValue;
}

function apply({ persist = false } = {}) {
  const resolved = resolve(preference);
  const root = document.documentElement;
  root.dataset.theme = resolved;

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute('content', THEME_COLORS[resolved]);

  if (persist) storage.set(THEME_KEY, preference);

  document.dispatchEvent(
    new CustomEvent(THEME_EVENT, { detail: { preference, resolved, persisted: persist } }),
  );
}

export function initTheme() {
  const stored = storage.get(THEME_KEY, null);
  preference = isPreference(stored) ? stored : 'system';
  apply({ persist: false });

  // Only keep following the OS while the user has not picked a fixed theme.
  systemQuery.addEventListener('change', () => {
    if (preference === 'system') apply({ persist: false });
  });
}

export function getThemePreference() {
  return preference;
}

export function getResolvedTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function setThemePreference(nextPreference, { persist = true } = {}) {
  preference = isPreference(nextPreference) ? nextPreference : 'system';
  apply({ persist });
}

export function toggleTheme() {
  setThemePreference(getResolvedTheme() === 'dark' ? 'light' : 'dark');
}
