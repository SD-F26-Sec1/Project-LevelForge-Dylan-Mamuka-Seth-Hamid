// Unit tests for the hash routes. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { editHash, parseRoute } from "../src/router.ts";

test("an empty hash goes to the start page", () => {
  assert.deepEqual(parseRoute(""), { view: "start" });
  assert.deepEqual(parseRoute("#/"), { view: "start" });
  assert.deepEqual(parseRoute("#nope"), { view: "start" });
});

test("#tutorial opens the tutorial level", () => {
  assert.deepEqual(parseRoute("#tutorial"), { view: "tutorial" });
  assert.deepEqual(parseRoute("#/tutorial"), { view: "tutorial" });
});

test("play and editor routes carry the level slug", () => {
  assert.deepEqual(parseRoute("#play"), { view: "play", slug: null });
  assert.deepEqual(parseRoute("#play/my-castle"), { view: "play", slug: "my-castle" });
  assert.deepEqual(parseRoute("#editor"), { view: "editor", slug: null });
  assert.deepEqual(parseRoute(editHash("a b")), { view: "editor", slug: "a b" });
});

test("old gallery links still open Browse", () => {
  assert.deepEqual(parseRoute("#gallery"), { view: "browse" });
  assert.deepEqual(parseRoute("#browse"), { view: "browse" });
});

test("log in and sign up share one page", () => {
  assert.deepEqual(parseRoute("#login"), { view: "auth", mode: "login" });
  assert.deepEqual(parseRoute("#signup"), { view: "auth", mode: "signup" });
});
