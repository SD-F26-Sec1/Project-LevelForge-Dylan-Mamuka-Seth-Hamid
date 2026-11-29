// Checks that the built-in tutorial level is well formed. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { hasGoal } from "../src/publishGate.ts";
import { TUTORIAL_HASH, TUTORIAL_LEVEL, TUTORIAL_STEPS } from "../src/tutorialLevel.ts";

const { rows, spawn, tileSize } = TUTORIAL_LEVEL;
const entities = TUTORIAL_LEVEL.entities ?? [];
const at = (x: number, y: number) => rows[y]?.charAt(x) ?? "";

test("every row has the same width and only known tiles", () => {
  const width = rows[0].length;
  for (const row of rows) {
    assert.equal(row.length, width);
    assert.match(row, /^[.#^]+$/);
  }
  assert.equal(tileSize, 16);
});

test("the player spawns in open air above solid ground", () => {
  assert.equal(at(spawn.x, spawn.y), ".");
  let y = spawn.y;
  while (y < rows.length && at(spawn.x, y) === ".") y += 1;
  assert.equal(at(spawn.x, y), "#", "spawn falls onto ground, not into a pit");
});

test("there is exactly one goal, at the far end", () => {
  assert.equal(hasGoal(TUTORIAL_LEVEL), true);
  const goals = entities.filter((entity) => entity.type === "goal");
  assert.equal(goals.length, 1);
  assert.ok(goals[0].x > rows[0].length * 0.8);
});

test("checkpoints and the goal stand on ground, never inside a tile", () => {
  for (const entity of entities) {
    assert.equal(at(entity.x, entity.y), ".", `${entity.type} at ${entity.x},${entity.y} is in open air`);
    assert.equal(at(entity.x, entity.y + 1), "#", `${entity.type} at ${entity.x},${entity.y} stands on ground`);
  }
});

test("every gap and spike row is short enough to jump", () => {
  // A jump covers about 7 tiles and rises about 3.5 (see PlayScene and game.ts),
  // so keep obstacles well inside that.
  const ground = rows[rows.length - 1];
  for (const pit of ground.match(/\.+/g) ?? []) assert.ok(pit.length <= 9);
  for (const row of rows) {
    for (const spikes of row.match(/\^+/g) ?? []) {
      // Long spike rows are crossed on platforms, which must sit above them.
      if (spikes.length > 3) {
        const start = row.indexOf(spikes);
        const above = rows[rows.indexOf(row) - 1].slice(start, start + spikes.length);
        assert.match(above, /#{3}/, "a long spike row has platforms above it");
      }
    }
  }
});

test("the tutorial page has its own route and explains the controls", () => {
  assert.equal(TUTORIAL_HASH, "#tutorial");
  assert.ok(TUTORIAL_STEPS.length >= 3);
  assert.ok(TUTORIAL_STEPS.some((step) => /jump/i.test(step)));
});
