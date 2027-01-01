export const API_EVENT = 'nexus:apichange';

const HEALTH_TIMEOUT_MS = 2500;
const REQUEST_TIMEOUT_MS = 5000;
const INSIGHTS_TIMEOUT_MS = 12000;

let info = { checked: false, available: false, aiConfigured: false, version: null };

export function getApiInfo() {
  return { ...info };
}

export function apiAvailable() {
  return info.available;
}

function publish(patch) {
  info = { ...info, ...patch };
  document.dispatchEvent(new CustomEvent(API_EVENT, { detail: getApiInfo() }));
}

class ApiError extends Error {
  constructor(message, { status = 0, code = 'network_error', fields = null, network = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.network = network;
  }
}

async function request(path, { method = 'GET', body, timeout = REQUEST_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  let response;

  try {
    response = await fetch(path, {
      method,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    throw new ApiError(
      error?.name === 'AbortError' ? 'The server took too long to respond.' : 'Could not reach the server.',
      { network: true },
    );
  } finally {
    window.clearTimeout(timer);
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(payload?.error?.message ?? `Request failed (${response.status}).`, {
      status: response.status,
      code: payload?.error?.code ?? 'http_error',
      fields: payload?.error?.fields ?? null,
    });
  }

  return payload;
}

/**
 * Checks whether the backend is reachable. On a static host the health probe
 * answers with the small static stub instead of a live API, so the app
 * quietly stays in frontend-only mode.
 */
export async function initApi() {
  try {
    const health = await request('api/health', { timeout: HEALTH_TIMEOUT_MS });
    const healthy = health?.status === 'ok' && health?.service === 'nexus-dashboard-api';
    publish({
      checked: true,
      available: healthy,
      aiConfigured: healthy && health?.ai?.configured === true,
      version: healthy && typeof health.version === 'string' ? health.version : null,
    });
  } catch {
    publish({ checked: true, available: false, aiConfigured: false, version: null });
  }
  return getApiInfo();
}

export function markApiOffline() {
  if (!info.available) return;
  publish({ available: false });
}

// Paths are relative to the page so the same build works at a domain root
// (the Node backend) and under a sub-path (static hosting such as Pages).
export async function fetchServerState() {
  return request('api/state');
}

export async function putServerSettings(settings) {
  return request('api/state/settings', { method: 'PUT', body: { settings } });
}

export async function putServerNotifications(read) {
  return request('api/state/notifications', { method: 'PUT', body: { read } });
}

export async function deleteServerState() {
  return request('api/state', { method: 'DELETE' });
}

/** Asks the backend for a workspace briefing (AI-written when configured, rules otherwise). */
export async function fetchInsights() {
  const payload = await request('api/insights', { method: 'POST', timeout: INSIGHTS_TIMEOUT_MS });
  if (!payload?.insight || typeof payload.insight !== 'object') {
    throw new ApiError('The server returned an empty briefing.', { code: 'bad_response' });
  }
  return payload.insight;
}
