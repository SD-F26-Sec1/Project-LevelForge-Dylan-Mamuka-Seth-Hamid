/**
 * Helpers for share links and the saved login session. Kept free of DOM and
 * Phaser code so they can run under Node's test runner.
 */

const PLAY_PREFIX = "#play/";

/** Hash route for playing one level, for example "#play/my-castle". */
export function playHash(slug: string): string {
  return `${PLAY_PREFIX}${encodeURIComponent(slug)}`;
}

/**
 * The full link a creator can send to someone. `pageUrl` is the current page
 * (window.location.href); any existing hash is replaced.
 */
export function shareUrl(pageUrl: string, slug: string): string {
  const url = new URL(pageUrl);
  url.hash = playHash(slug);
  return url.toString();
}

/** The slug in a "#play/<slug>" hash, or null for any other hash. */
export function slugFromHash(hash: string): string | null {
  if (!hash.startsWith(PLAY_PREFIX)) return null;

  const raw = hash.slice(PLAY_PREFIX.length);
  if (!raw) return null;

  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * True when a JWT has an `exp` claim in the past (or cannot be read). The
 * backend rejects expired tokens, so the client drops them before sending.
 */
export function isTokenExpired(token: string, nowMs: number): boolean {
  const payload = token.split(".")[1];
  if (!payload) return true;

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(base64)) as { exp?: unknown };
    return typeof json.exp !== "number" || json.exp * 1000 <= nowMs;
  } catch {
    return true;
  }
}

export interface Session {
  username: string;
  token: string;
}

const SESSION_KEY = "levelforge.session";

/** Minimal storage interface so tests can pass a fake instead of localStorage. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function defaultStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function saveSession(
  session: Session,
  store: KeyValueStore | null = defaultStore(),
): void {
  try {
    store?.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Storage can be full or blocked; the user just has to log in again.
  }
}

export function clearSession(
  store: KeyValueStore | null = defaultStore(),
): void {
  try {
    store?.removeItem(SESSION_KEY);
  } catch {
    // Nothing to clear.
  }
}

/** The saved session, or null if there is none or its token has expired. */
export function loadSession(
  store: KeyValueStore | null = defaultStore(),
  nowMs: number = Date.now(),
): Session | null {
  let session: Session;

  try {
    const raw = store?.getItem(SESSION_KEY);
    if (!raw) return null;
    session = JSON.parse(raw) as Session;
  } catch {
    return null;
  }

  if (
    typeof session?.username !== "string" ||
    typeof session?.token !== "string" ||
    isTokenExpired(session.token, nowMs)
  ) {
    clearSession(store);
    return null;
  }

  return session;
}
