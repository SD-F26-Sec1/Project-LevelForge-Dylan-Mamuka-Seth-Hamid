// Unit tests for the beat-before-publish rule. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { PublishGate, hasGoal } from "../src/publishGate.ts";
import type { LevelData } from "../src/level.ts";

function level(overrides: Partial<LevelData> = {}): LevelData {
  return {
    formatVersion: 1,
    tileSize: 16,
    spawn: { x: 2, y: 2 },
    rows: ["....", "....", "####"],
    entities: [{ type: "goal", x: 3, y: 1 }],
    ...overrides,
  };
}

test("publishing is locked before the level has been beaten", () => {
  assert.equal(new PublishGate().canPublish(level()), false);
});

test("beating the level unlocks publishing", () => {
  const gate = new PublishGate();
  gate.markBeaten(level());
  assert.equal(gate.canPublish(level()), true);
});

test("an identical copy of the beaten level can be published", () => {
  const gate = new PublishGate();
  gate.markBeaten(level());
  assert.equal(gate.canPublish(structuredClone(level())), true);
});

test("editing the level after beating it locks publishing again", () => {
  const gate = new PublishGate();
  gate.markBeaten(level());
  assert.equal(gate.canPublish(level({ rows: ["....", "#...", "####"] })), false);
});

test("moving the goal or adding a checkpoint locks publishing", () => {
  const gate = new PublishGate();
  gate.markBeaten(level());
  assert.equal(gate.canPublish(level({ entities: [{ type: "goal", x: 2, y: 1 }] })), false);
  assert.equal(
    gate.canPublish(
      level({
        entities: [
          { type: "goal", x: 3, y: 1 },
          { type: "checkpoint", x: 1, y: 1 },
        ],
      }),
    ),
    false,
  );
});

test("entity order does not matter", () => {
  const a = level({
    entities: [
      { type: "checkpoint", x: 1, y: 1 },
      { type: "goal", x: 3, y: 1 },
    ],
  });
  const b = level({ entities: [...a.entities!].reverse() });
  const gate = new PublishGate();
  gate.markBeaten(a);
  assert.equal(gate.canPublish(b), true);
});

test("changing the level back to the beaten version unlocks it again", () => {
  const gate = new PublishGate();
  gate.markBeaten(level());
  assert.equal(gate.canPublish(level({ spawn: { x: 1, y: 1 } })), false);
  assert.equal(gate.canPublish(level()), true);
});

test("reset forgets the beaten level", () => {
  const gate = new PublishGate();
  gate.markBeaten(level());
  gate.reset();
  assert.equal(gate.canPublish(level()), false);
});

test("hasGoal detects whether a level can be beaten", () => {
  assert.equal(hasGoal(level()), true);
  assert.equal(hasGoal(level({ entities: [] })), false);
  assert.equal(hasGoal(level({ entities: undefined })), false);
});
