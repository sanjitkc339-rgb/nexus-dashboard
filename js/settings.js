import { DEFAULT_SETTINGS } from './data.js';
import { storage } from './storage.js';

export const SETTINGS_KEY = 'settings';
export const SETTINGS_EVENT = 'nexus:settingschange';

export const ACCENTS = [
  { id: 'iris', label: 'Iris' },
  { id: 'teal', label: 'Teal' },
  { id: 'blue', label: 'Blue' },
  { id: 'rose', label: 'Rose' },
];

const ACCENT_IDS = ACCENTS.map((accent) => accent.id);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Applies the visual preferences (accent ramp and reduced motion) to the
 * document root. Unknown values fall back to the defaults so hand-edited
 * localStorage can never leave the UI in a broken state.
 */
export function applyAppearance(settings = getSettings()) {
  const root = document.documentElement;
  const appearance =
    settings && typeof settings === 'object' && settings.appearance ? settings.appearance : {};
  root.dataset.accent = ACCENT_IDS.includes(appearance.accent) ? appearance.accent : ACCENTS[0].id;
  if (appearance.reduceMotion === true) root.dataset.motion = 'reduced';
  else delete root.dataset.motion;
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
  applyAppearance(normalized);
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
