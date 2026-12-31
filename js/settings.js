import { DEFAULT_SETTINGS } from './data.js';
import { storage } from './storage.js';

export const SETTINGS_KEY = 'settings';
export const SETTINGS_EVENT = 'nexus:settingschange';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Copies known keys only, keeping defaults when a stored value is missing or
 * has the wrong shape. Keeps hand-edited localStorage from breaking the UI.
 */
function normalizeSection(defaults, saved) {
  const section = {};
  Object.keys(defaults).forEach((key) => {
    const fallback = defaults[key];
    const candidate = saved && typeof saved === 'object' ? saved[key] : undefined;
    const valid =
      typeof fallback === 'boolean'
        ? typeof candidate === 'boolean'
        : typeof candidate === 'string' && candidate.trim() !== '';
    section[key] = valid ? candidate : fallback;
  });
  return section;
}

export function normalizeSettings(saved) {
  const result = {};
  Object.keys(DEFAULT_SETTINGS).forEach((section) => {
    result[section] = normalizeSection(DEFAULT_SETTINGS[section], saved?.[section]);
  });
  return result;
}

export function getSettings() {
  return normalizeSettings(storage.get(SETTINGS_KEY, null));
}

export function saveSettings(next) {
  const normalized = normalizeSettings(next);
  storage.set(SETTINGS_KEY, normalized);
  document.dispatchEvent(new CustomEvent(SETTINGS_EVENT, { detail: { settings: normalized } }));
  return normalized;
}

export function updateSettings(patch) {
  const current = getSettings();
  const merged = clone(current);
  Object.entries(patch).forEach(([section, values]) => {
    merged[section] = { ...current[section], ...values };
  });
  return saveSettings(merged);
}

export function resetSettings() {
  storage.remove(SETTINGS_KEY);
  return saveSettings(DEFAULT_SETTINGS);
}
