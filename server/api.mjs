import * as dataset from '../js/data.js';
import { generateInsight } from './ai.mjs';
import { validateReadNotifications, validateSettings } from './validate.mjs';

const META_KEYS = new Set(['WORKSPACE', 'DATA_AS_OF', 'SNAPSHOT_TIME']);
const MAX_BODY_BYTES = 16 * 1024;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

class HttpError extends Error {
  constructor(status, code, message, { headers = {}, fields = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
    this.fields = fields;
  }
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    ...SECURITY_HEADERS,
    ...headers,
  });
  res.end(body);
}

/** Everything in js/data.js except helper functions, ready to serialize as JSON. */
function collectDataset() {
  const data = {};
  for (const [key, value] of Object.entries(dataset)) {
    if (typeof value === 'function' || META_KEYS.has(key)) continue;
    data[key] = value;
  }
  return data;
}

const BOOTSTRAP_DATA = collectDataset();

async function readJsonBody(req) {
  const contentType = String(req.headers['content-type'] ?? '').toLowerCase();
  if (!contentType.startsWith('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Send JSON with Content-Type: application/json.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, 'payload_too_large', `Request body must be ${MAX_BODY_BYTES} bytes or smaller.`);
    }
    chunks.push(chunk);
  }

  if (size === 0) throw new HttpError(400, 'bad_request', 'Request body is required.');
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'bad_request', 'Request body must be valid JSON.');
  }
}

/** Small fixed-window limiter for write endpoints, keyed by client address. */
function createWriteLimiter({ windowMs = 5 * 60_000, max = 120 } = {}) {
  const hits = new Map();

  return function consume(key) {
    const now = Date.now();
    if (hits.size > 500) {
      for (const [entryKey, entry] of hits) {
        if (now - entry.start >= windowMs) hits.delete(entryKey);
      }
    }
    const entry = hits.get(key);
    if (!entry || now - entry.start >= windowMs) {
      hits.set(key, { start: now, count: 1 });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    entry.count += 1;
    return {
      allowed: entry.count <= max,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000)),
    };
  };
}

function validationError(fields) {
  return new HttpError(422, 'validation_failed', 'Check the highlighted fields.', { fields });
}

export function createApi({ config, store, startedAt = Date.now() }) {
  const consumeWrite = createWriteLimiter();

  function guardWrite(req) {
    const verdict = consumeWrite(req.socket.remoteAddress ?? 'unknown');
    if (!verdict.allowed) {
      throw new HttpError(429, 'rate_limited', 'Too many write requests. Try again shortly.', {
        headers: { 'Retry-After': String(verdict.retryAfterSeconds) },
      });
    }
  }

  const routes = [
    {
      method: 'GET',
      path: '/api/health',
      handler: (_req, res) => {
        sendJson(res, 200, {
          status: 'ok',
          service: 'nexus-dashboard-api',
          version: config.version,
          uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
          ai: { configured: config.ai.configured },
        });
      },
    },
    {
      method: 'GET',
      path: '/api/bootstrap',
      handler: (_req, res) => {
        sendJson(res, 200, {
          meta: {
            workspace: dataset.WORKSPACE,
            asOf: dataset.DATA_AS_OF,
            snapshotAt: dataset.SNAPSHOT_TIME,
            generatedAt: new Date().toISOString(),
            version: config.version,
          },
          data: BOOTSTRAP_DATA,
        });
      },
    },
    {
      method: 'POST',
      path: '/api/insights',
      handler: async (req, res) => {
        guardWrite(req);
        // The briefing is computed from the server's own dataset, so no body is needed.
        req.resume();
        const insight = await generateInsight(config);
        sendJson(res, 200, { insight });
      },
    },
    {
      method: 'GET',
      path: '/api/state',
      handler: (_req, res) => {
        sendJson(res, 200, { state: store.snapshot() });
      },
    },
    {
      method: 'PUT',
      path: '/api/state/settings',
      handler: async (req, res) => {
        guardWrite(req);
        const body = await readJsonBody(req);
        if (!body || typeof body !== 'object' || Array.isArray(body) || !('settings' in body)) {
          throw validationError({ settings: 'Send a settings object in the "settings" field.' });
        }
        const result = validateSettings(body.settings);
        if (!result.ok) throw validationError(result.fields);
        const state = await store.setSettings(result.value);
        sendJson(res, 200, { settings: state.settings, updatedAt: state.updatedAt });
      },
    },
    {
      method: 'PUT',
      path: '/api/state/notifications',
      handler: async (req, res) => {
        guardWrite(req);
        const body = await readJsonBody(req);
        const result = validateReadNotifications(body && typeof body === 'object' ? body.read : undefined);
        if (!result.ok) throw validationError(result.fields);
        const state = await store.setReadNotifications(result.value);
        sendJson(res, 200, {
          readNotifications: state.readNotifications,
          updatedAt: state.updatedAt,
        });
      },
    },
    {
      method: 'DELETE',
      path: '/api/state',
      handler: async (req, res) => {
        guardWrite(req);
        const state = await store.clear();
        sendJson(res, 200, { state });
      },
    },
  ];

  async function handle(req, res, url) {
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    try {
      const matches = routes.filter((route) => route.path === pathname);
      if (matches.length === 0) {
        throw new HttpError(404, 'not_found', 'Unknown API endpoint.');
      }

      const route = matches.find((item) => item.method === req.method);
      if (!route) {
        const allow = [...new Set(matches.map((item) => item.method))].join(', ');
        throw new HttpError(405, 'method_not_allowed', `Use ${allow} for this endpoint.`, {
          headers: { Allow: allow },
        });
      }

      await route.handler(req, res);
    } catch (error) {
      const known = error instanceof HttpError;
      if (!known) {
        console.error(`[api] ${req.method} ${pathname} failed: ${error.message}`);
      }
      if (res.headersSent) {
        res.end();
        return;
      }
      sendJson(
        res,
        known ? error.status : 500,
        {
          error: {
            code: known ? error.code : 'internal_error',
            message: known ? error.message : 'Something went wrong on the server.',
            ...(known && error.fields ? { fields: error.fields } : {}),
          },
        },
        known ? error.headers : {},
      );
      if (!res.writableEnded) req.resume();
    }
  }

  return { handle };
}
