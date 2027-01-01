import * as dataset from '../js/data.js';

const META_KEYS = new Set(['WORKSPACE', 'DATA_AS_OF', 'SNAPSHOT_TIME']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
};

class HttpError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.headers = headers;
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

export function createApi({ config, startedAt = Date.now() }) {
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
        throw new HttpError(405, 'method_not_allowed', `Use ${allow} for this endpoint.`, { Allow: allow });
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
          },
        },
        known ? error.headers : {},
      );
      if (!known) req.resume();
    }
  }

  return { handle };
}
