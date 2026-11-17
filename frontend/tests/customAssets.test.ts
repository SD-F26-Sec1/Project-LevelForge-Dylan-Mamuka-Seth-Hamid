// Unit tests for the custom art rules. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ASSET_SLOTS,
  MAX_ASSET_BYTES,
  assetUrl,
  fitRect,
  isAssetUri,
  normalizeAssets,
  slotSize,
  uploadProblem,
} from "../src/customAssets.ts";

const URI = "/api/assets/0f8fad5b-d9cb-469f-a165-70867728950e";

test("every slot the editor shows is a known slot", () => {
  assert.deepEqual(
    ASSET_SLOTS.map(({ slot }) => slot),
    ["ground", "spikes", "checkpoint", "goal", "player"],
  );
});

test("only URIs from our own asset API are accepted", () => {
  assert.equal(isAssetUri(URI), true);
  assert.equal(isAssetUri("https://evil.example/tracker.png"), false);
  assert.equal(isAssetUri("/api/assets/../levels"), false);
  assert.equal(isAssetUri("/api/assets/"), false);
  assert.equal(isAssetUri(42), false);
});

test("normalizeAssets keeps valid slots and drops everything else", () => {
  assert.deepEqual(
    normalizeAssets({ ground: URI, player: "http://x.test/a.png", sky: URI, goal: 7 }),
    { ground: URI },
  );
});

test("normalizeAssets returns undefined when there is no valid art", () => {
  assert.equal(normalizeAssets(undefined), undefined);
  assert.equal(normalizeAssets(null), undefined);
  assert.equal(normalizeAssets("ground"), undefined);
  assert.equal(normalizeAssets([URI]), undefined);
  assert.equal(normalizeAssets({}), undefined);
  assert.equal(normalizeAssets({ ground: "nope" }), undefined);
});

test("assetUrl joins the API base and the URI", () => {
  assert.equal(assetUrl("http://localhost:8080", URI), `http://localhost:8080${URI}`);
  assert.equal(assetUrl("https://api.example.com/", URI), `https://api.example.com${URI}`);
});

test("uploadProblem checks the file type and size", () => {
  assert.equal(uploadProblem({ type: "image/png", size: 1000 }), null);
  assert.equal(uploadProblem({ type: "image/webp", size: MAX_ASSET_BYTES }), null);
  assert.match(uploadProblem({ type: "image/svg+xml", size: 100 }) ?? "", /PNG, JPEG, GIF or WebP/);
  assert.match(uploadProblem({ type: "image/png", size: MAX_ASSET_BYTES + 1 }) ?? "", /too big/);
});

test("art is drawn at the same size as the built-in textures", () => {
  assert.deepEqual(slotSize("ground", 16), { width: 16, height: 16 });
  assert.deepEqual(slotSize("player", 16), { width: 12, height: 16 });
});

test("stretch fills the whole tile", () => {
  assert.deepEqual(fitRect(64, 32, 16, 16, "stretch"), { x: 0, y: 0, width: 16, height: 16 });
});

test("contain keeps the shape and sits on the bottom edge, centered", () => {
  // A wide image in a square tile: full width, resting on the bottom.
  assert.deepEqual(fitRect(64, 32, 16, 16, "contain"), { x: 0, y: 8, width: 16, height: 8 });
  // A tall image in the player's 12x16 box: full height, centered.
  assert.deepEqual(fitRect(32, 64, 12, 16, "contain"), { x: 2, y: 0, width: 8, height: 16 });
});
