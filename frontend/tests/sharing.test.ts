import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isTokenExpired,
  loadSession,
  playHash,
  saveSession,
  shareUrl,
  slugFromHash,
  type KeyValueStore,
} from "../src/sharing.ts";

function fakeToken(expSeconds: number): string {
  const payload = btoa(JSON.stringify({ sub: "dylan", exp: expSeconds }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${payload}.signature`;
}

function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

test("share link points at the play route and replaces any old hash", () => {
  assert.equal(
    shareUrl("https://levelforge-frontend.onrender.com/#editor", "my-castle"),
    "https://levelforge-frontend.onrender.com/#play/my-castle",
  );
  assert.equal(
    shareUrl("http://localhost:5173/", "a"),
    "http://localhost:5173/#play/a",
  );
});

test("slug is read back from the play hash", () => {
  assert.equal(slugFromHash(playHash("my-castle")), "my-castle");
  assert.equal(slugFromHash("#play/"), null);
  assert.equal(slugFromHash("#editor"), null);
  assert.equal(slugFromHash(""), null);
});

test("token expiry is read from the JWT exp claim", () => {
  const now = 1_800_000_000_000;
  assert.equal(isTokenExpired(fakeToken(now / 1000 + 60), now), false);
  assert.equal(isTokenExpired(fakeToken(now / 1000 - 60), now), true);
  assert.equal(isTokenExpired("not-a-jwt", now), true);
});

test("session survives a round trip and is dropped once expired", () => {
  const store = memoryStore();
  const now = 1_800_000_000_000;
  const token = fakeToken(now / 1000 + 60);

  saveSession({ username: "dylan", token }, store);
  assert.deepEqual(loadSession(store, now), { username: "dylan", token });

  assert.equal(loadSession(store, now + 120_000), null);
  assert.equal(store.getItem("levelforge.session"), null);
});
