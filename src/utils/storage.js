/**
 * HabitFlow Storage — file-backed via local Express API
 *
 * All data lives in  server/data/<key>.json  — plain, human-readable files
 * you can open, edit, and back up directly.
 *
 * Architecture:
 *   React component  →  storage.get / storage.set (sync, uses in-memory cache)
 *   Background sync  →  GET /api/:key  /  PUT /api/:key  (hits Express server)
 *
 * The cache means components never wait for disk I/O.
 * On first load, useStorage() fetches every key from the server.
 */

const API = 'http://localhost:3001/api';

const DEFAULTS = {
  habits:           [],
  habitLogs:        {},
  transactions:     [],
  tasks:            {},
  workouts:         [],
  notes:            [],
  settings:         { darkMode: false, name: 'User' },
  customCategories: { income: [], expense: [] },
};

// ── In-memory cache ────────────────────────────────────────────────────────────
const cache = { ...DEFAULTS };
let   serverReachable = false;

// ── Low-level fetch helpers ────────────────────────────────────────────────────
async function apiFetch(key) {
  const res  = await fetch(`${API}/${key}`);
  const json = await res.json();
  return json.data;
}

async function apiWrite(key, value) {
  await fetch(`${API}/${key}`, {
    method:  'PUT',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ data: value }),
  });
}

// ── Public API  (used by every component) ─────────────────────────────────────
export const storage = {
  /** Synchronous read from cache.  Components call this exactly as before. */
  get(key) {
    return cache[key] ?? DEFAULTS[key];
  },

  /** Synchronous write to cache + async persist to disk. */
  set(key, value) {
    cache[key] = value;
    if (serverReachable) {
      apiWrite(key, value).catch(err =>
        console.warn(`[storage] write ${key}.json failed:`, err.message)
      );
    }
    return true;
  },

  /** Pull every key from the server into the cache.
   *  Called once by <App> on mount via useStorage(). */
  async loadAll() {
    try {
      const keys = Object.keys(DEFAULTS);
      const results = await Promise.all(keys.map(k => apiFetch(k)));
      keys.forEach((k, i) => { cache[k] = results[i]; });
      serverReachable = true;
      console.log('[storage] loaded from server/data/*.json ✓');
    } catch (err) {
      serverReachable = false;
      console.warn('[storage] server unreachable — using defaults. Is the server running?\n  cd server && node index.js');
    }
  },

  isServerReachable() { return serverReachable; },

  // ── Export / Import (kept for the sidebar buttons) ──────────────────────────
  exportAll() {
    const bundle = {};
    Object.keys(DEFAULTS).forEach(k => { bundle[k] = cache[k]; });
    return bundle;
  },

  downloadAll() {
    window.location.href = `${API}/export`;
  },

  async importAll(jsonString) {
    try {
      const bundle = JSON.parse(jsonString);
      Object.keys(DEFAULTS).forEach(k => {
        if (bundle[k] !== undefined) cache[k] = bundle[k];
      });
      // Push to server
      await fetch(`${API}/import`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    jsonString,
      });
      return true;
    } catch {
      return false;
    }
  },
};
