import { createReadStream, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

// Only these folders and root files are ever served. Anything else — server
// code, dotfiles, .env, package.json, local storage — stays private even if a
// request guesses its path.
const PUBLIC_DIRS = new Set(['assets', 'css', 'js', 'docs']);
const PUBLIC_FILES = new Set(['index.html', 'README.md', 'LICENSE']);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function isPublicPath(relativePath) {
  const parts = relativePath.split('/').filter(Boolean);
  if (parts.length === 0) return false;
  if (parts.some((part) => part === '..' || part.startsWith('.'))) return false;
  if (parts.length === 1) return PUBLIC_FILES.has(parts[0]);
  return PUBLIC_DIRS.has(parts[0]);
}

function sendNotFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
  res.end('Not found');
}

function sendBadRequest(res) {
  res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', ...SECURITY_HEADERS });
  res.end('Bad request');
}

/** Serves the static frontend from the allowlisted public files. */
export function serveStatic(root, req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      'Content-Type': 'text/plain; charset=utf-8',
      Allow: 'GET, HEAD',
      ...SECURITY_HEADERS,
    });
    res.end('Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendBadRequest(res);
    return;
  }

  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = resolve(root, relativePath);

  // Reject traversal and anything outside the public allowlist with a plain 404.
  if (!filePath.startsWith(root + sep) || !isPublicPath(relativePath.replace(/\\/g, '/'))) {
    sendNotFound(res);
    return;
  }

  let stats;
  try {
    stats = statSync(filePath);
  } catch {
    sendNotFound(res);
    return;
  }
  if (!stats.isFile()) {
    sendNotFound(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': MIME_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': stats.size,
    'Cache-Control': 'no-cache',
    ...SECURITY_HEADERS,
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  const stream = createReadStream(filePath);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}
