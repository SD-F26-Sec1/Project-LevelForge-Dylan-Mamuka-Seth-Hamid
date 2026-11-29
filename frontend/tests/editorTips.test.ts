// Unit tests for when the editor tips panel opens by itself. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { EDITOR_TIPS, EDITOR_TIPS_KEY, markEditorTipsSeen, shouldShowEditorTips } from "../src/editorTips.ts";
import type { KeyValueStore } from "../src/sharing.ts";

function memoryStore(): KeyValueStore {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

function brokenStore(): KeyValueStore {
  return {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
    removeItem: () => {
      throw new Error("blocked");
    },
  };
}

test("the tips open the first time someone visits the editor", () => {
  assert.equal(shouldShowEditorTips(memoryStore()), true);
});

test("once the tips are closed they don't open by themselves again", () => {
  const store = memoryStore();
  markEditorTipsSeen(store);
  assert.equal(store.getItem(EDITOR_TIPS_KEY), "1");
  assert.equal(shouldShowEditorTips(store), false);
});

test("the tips still open when storage is missing or blocked", () => {
  assert.equal(shouldShowEditorTips(null), true);
  assert.equal(shouldShowEditorTips(brokenStore()), true);
  assert.doesNotThrow(() => markEditorTipsSeen(brokenStore()));
  assert.doesNotThrow(() => markEditorTipsSeen(null));
});

test("the tips cover building, playing and sharing", () => {
  assert.deepEqual(
    EDITOR_TIPS.map((section) => section.title),
    ["Build", "Play", "Share"],
  );
  for (const section of EDITOR_TIPS) {
    assert.ok(section.points.length > 0, `${section.title} has tips`);
  }
});
