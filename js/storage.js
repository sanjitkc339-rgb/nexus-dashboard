const PREFIX = 'nexus.v1.';
const memoryStore = new Map();

function getLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Thin, fault-tolerant wrapper around localStorage. Values are stored as JSON,
 * invalid entries fall back to the supplied default, and private-mode or
 * quota errors degrade to an in-memory store for the current session.
 */
export const storage = {
  get(key, fallback = null) {
    let raw;
    try {
      const store = getLocalStorage();
      raw = store ? store.getItem(PREFIX + key) : memoryStore.get(key);
    } catch {
      raw = memoryStore.get(key);
    }

    if (raw === null || raw === undefined) return fallback;

    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    let raw;
    try {
      raw = JSON.stringify(value);
    } catch {
      return false;
    }
    if (raw === undefined) return false;

    try {
      const store = getLocalStorage();
      if (store) {
        store.setItem(PREFIX + key, raw);
      } else {
        memoryStore.set(key, raw);
      }
      return true;
    } catch {
      memoryStore.set(key, raw);
      return false;
    }
  },

  remove(key) {
    memoryStore.delete(key);
    try {
      getLocalStorage()?.removeItem(PREFIX + key);
    } catch {
      /* Nothing else to clean up. */
    }
  },

  clear() {
    memoryStore.clear();
    try {
      const store = getLocalStorage();
      if (!store) return;
      const keys = [];
      for (let index = 0; index < store.length; index += 1) {
        const key = store.key(index);
        if (key && key.startsWith(PREFIX)) keys.push(key);
      }
      keys.forEach((key) => store.removeItem(key));
    } catch {
      /* In-memory values are already cleared. */
    }
  },
};
