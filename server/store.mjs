import { existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const STATE_VERSION = 1;

function emptyState() {
  return { version: STATE_VERSION, updatedAt: null, settings: null, readNotifications: null };
}

/**
 * Tiny JSON-file store for workspace state. The file lives outside the
 * public folders (server/storage/ by default and is gitignored), writes are
 * serialized and atomic, and a missing or damaged file falls back to empty.
 */
export function createStore(file) {
  let state = load();
  let writeChain = Promise.resolve();

  function load() {
    if (!existsSync(file)) return emptyState();
    try {
      const parsed = JSON.parse(readFileSync(file, 'utf8'));
      if (!parsed || typeof parsed !== 'object' || parsed.version !== STATE_VERSION) {
        return emptyState();
      }
      return {
        version: STATE_VERSION,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
        settings:
          parsed.settings && typeof parsed.settings === 'object' && !Array.isArray(parsed.settings)
            ? parsed.settings
            : null,
        readNotifications: Array.isArray(parsed.readNotifications)
          ? parsed.readNotifications.filter((id) => typeof id === 'string')
          : null,
      };
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.warn(`[store] Ignoring unreadable state file (${error.code ?? error.name}).`);
      }
      return emptyState();
    }
  }

  function snapshot() {
    return {
      settings: state.settings ? JSON.parse(JSON.stringify(state.settings)) : null,
      readNotifications: state.readNotifications ? [...state.readNotifications] : null,
      updatedAt: state.updatedAt,
    };
  }

  function persist() {
    const data = `${JSON.stringify(state, null, 2)}\n`;
    const write = writeChain
      .catch(() => {})
      .then(async () => {
        await mkdir(dirname(file), { recursive: true });
        const temp = `${file}.${process.pid}.tmp`;
        await writeFile(temp, data, 'utf8');
        await rename(temp, file);
      });
    writeChain = write;
    return write;
  }

  return {
    snapshot,

    async setSettings(settings) {
      state = { ...state, settings, updatedAt: new Date().toISOString() };
      await persist();
      return snapshot();
    },

    async setReadNotifications(readNotifications) {
      state = { ...state, readNotifications, updatedAt: new Date().toISOString() };
      await persist();
      return snapshot();
    },

    async clear() {
      state = emptyState();
      await persist();
      return snapshot();
    },
  };
}
