#!/usr/bin/env node
// Nexus Dashboard backend + static frontend in one zero-dependency process.
//
//   node server/index.mjs                 → http://localhost:4173
//   node server/index.mjs --open          → also opens the default browser
//   node server/index.mjs --port 8080     → use another port
//   node server/index.mjs --host 0.0.0.0  → listen on all interfaces

import { exec } from 'node:child_process';
import { createServer } from 'node:http';
import { relative } from 'node:path';
import { createApi } from './api.mjs';
import { getConfig, ROOT } from './config.mjs';
import { loadEnv } from './env.mjs';
import { serveStatic } from './static.mjs';
import { createStore } from './store.mjs';

loadEnv(ROOT);

const args = process.argv.slice(2);
function flagValue(name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

const config = getConfig({ port: flagValue('--port'), host: flagValue('--host') });
const shouldOpen = args.includes('--open');
const startedAt = Date.now();
const store = createStore(config.dataFile);
const api = createApi({ config, store, startedAt });

const server = createServer((req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad request');
    return;
  }

  if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
    api.handle(req, res, url);
    return;
  }

  serveStatic(ROOT, req, res, url);
});

let port = config.port;
let attempts = 0;

server.on('error', (error) => {
  // Only shuffle forward when the port was left at its local default.
  if (error.code === 'EADDRINUSE' && !config.portLocked && attempts < 20) {
    attempts += 1;
    port += 1;
    server.listen(port, config.host);
    return;
  }
  const reason = error.code === 'EADDRINUSE' ? `port ${port} is already in use` : error.message;
  console.error(`Could not start Nexus Dashboard: ${reason}`);
  process.exit(1);
});

server.on('listening', () => {
  const browserUrl = `http://localhost:${port}/`;
  console.log(`Nexus Dashboard is running at ${browserUrl}`);
  console.log(`  API health:  ${browserUrl}api/health`);
  console.log(`  State file:  ${relative(ROOT, config.dataFile) || config.dataFile}`);
  console.log(`  Secrets:     ${config.ai.configured ? 'LLM_API_KEY loaded on the server' : 'no external API keys set'}`);
  console.log('Press Ctrl+C to stop.');

  if (shouldOpen) {
    const command =
      process.platform === 'win32'
        ? `start "" "${browserUrl}"`
        : process.platform === 'darwin'
          ? `open "${browserUrl}"`
          : `xdg-open "${browserUrl}"`;
    exec(command);
  }
});

server.listen(port, config.host);

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 2_000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
