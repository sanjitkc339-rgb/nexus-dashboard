import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

const packageJson = JSON.parse(readFileSync(resolve(ROOT, 'package.json'), 'utf8'));
export const APP_VERSION = packageJson.version;

function readPort(value) {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 && port < 65_536 ? port : null;
}

function readBaseUrl(value) {
  const fallback = 'https://api.openai.com/v1';
  if (!value) return fallback;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return fallback;
    return url.href.replace(/\/+$/, '');
  } catch {
    return fallback;
  }
}

/**
 * Reads runtime configuration from the environment. Optional AI settings are
 * only ever used by the server; the API key never leaves this process.
 */
export function getConfig(overrides = {}) {
  const apiKey = (process.env.LLM_API_KEY ?? '').trim();
  const production = process.env.NODE_ENV === 'production';
  const envPort = readPort(process.env.PORT);
  const overridePort = readPort(overrides.port);

  return {
    root: ROOT,
    version: APP_VERSION,
    production,
    host: overrides.host || process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1'),
    port: overridePort ?? envPort ?? 4173,
    portLocked: Boolean(overridePort ?? envPort),
    dataFile: process.env.DATA_FILE
      ? resolve(ROOT, process.env.DATA_FILE)
      : resolve(ROOT, 'server/storage/workspace.json'),
    ai: {
      configured: apiKey !== '',
      apiKey,
      baseUrl: readBaseUrl((process.env.LLM_BASE_URL ?? '').trim()),
      model: (process.env.LLM_MODEL ?? '').trim() || 'gpt-4o-mini',
      timeoutMs: 8_000,
    },
  };
}
