import {
  apiAvailable,
  deleteServerState,
  fetchServerState,
  markApiOffline,
  putServerNotifications,
  putServerSettings,
} from './api.js';
import { notifications } from './data.js';
import { NOTIFICATIONS_EVENT, READ_NOTIFICATIONS_KEY } from './notifications.js';
import { normalizeSettings, SETTINGS_EVENT, SETTINGS_KEY } from './settings.js';
import { storage } from './storage.js';

const VALID_NOTIFICATION_IDS = new Set(notifications.map((item) => item.id));

function cleanReadIds(value) {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(value.filter((id) => typeof id === 'string' && VALID_NOTIFICATION_IDS.has(id))),
  ];
}

function reportFailure(error) {
  if (error?.network) markApiOffline();
}

/**
 * Pulls saved state from the backend before the UI boots. When the server
 * has never been written to, anything saved in this browser is uploaded so
 * preferences carry over from frontend-only use.
 */
export async function hydrateFromServer() {
  if (!apiAvailable()) return false;

  let state;
  try {
    ({ state } = await fetchServerState());
  } catch (error) {
    reportFailure(error);
    return false;
  }
  if (!state || typeof state !== 'object') return false;

  if (state.settings && typeof state.settings === 'object') {
    storage.set(SETTINGS_KEY, normalizeSettings(state.settings));
  } else {
    const local = storage.get(SETTINGS_KEY, null);
    if (local && typeof local === 'object') {
      putServerSettings(normalizeSettings(local)).catch(reportFailure);
    }
  }

  if (Array.isArray(state.readNotifications)) {
    storage.set(READ_NOTIFICATIONS_KEY, cleanReadIds(state.readNotifications));
  } else {
    const localReads = cleanReadIds(storage.get(READ_NOTIFICATIONS_KEY, []));
    if (localReads.length > 0) {
      putServerNotifications(localReads).catch(reportFailure);
    }
  }

  return true;
}

/** Mirrors saved settings and notification receipts to the backend when one is available. */
export function initServerSync() {
  document.addEventListener(SETTINGS_EVENT, (event) => {
    if (!apiAvailable()) return;
    const settings = event.detail?.settings;
    if (!settings) return;
    putServerSettings(settings).catch(reportFailure);
  });

  document.addEventListener(NOTIFICATIONS_EVENT, (event) => {
    if (!apiAvailable()) return;
    const read = cleanReadIds(event.detail?.read ?? storage.get(READ_NOTIFICATIONS_KEY, []));
    putServerNotifications(read).catch(reportFailure);
  });
}

/** Clears workspace state on the backend (used by "Reset workspace data"). */
export async function clearRemoteState() {
  if (!apiAvailable()) return false;
  try {
    await deleteServerState();
    return true;
  } catch (error) {
    reportFailure(error);
    return false;
  }
}
