// Unit tests for the level editor's logic. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { LevelEditor, MAX_COLS, MIN_COLS, TILE, createBlankLevel } from "../src/editorModel.ts";

test("blank level has a solid ground row and spawn above it", () => {
  const level = createBlankLevel(10, 6);
  assert.equal(level.rows.length, 6);
  assert.equal(level.rows[5], "##########");
  assert.equal(level.rows[0], "..........");
  assert.deepEqual(level.spawn, { x: 2, y: 3 });
  assert.deepEqual(level.entities, [{ type: "goal", x: 7, y: 4 }]);
});

test("placing and erasing tiles", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  assert.equal(editor.apply("solid", 5, 1), true);
  assert.equal(editor.tileAt(5, 1), TILE.solid);
  assert.equal(editor.apply("hazard", 6, 1), true);
  assert.equal(editor.tileAt(6, 1), TILE.hazard);
  assert.equal(editor.apply("erase", 5, 1), true);
  assert.equal(editor.tileAt(5, 1), TILE.empty);
});

test("painting the same tile twice is not a change", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.apply("solid", 1, 1);
  assert.equal(editor.apply("solid", 1, 1), false);
});

test("out of bounds edits are ignored", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  assert.equal(editor.apply("solid", -1, 0), false);
  assert.equal(editor.apply("solid", 10, 0), false);
  assert.equal(editor.apply("solid", 0, 6), false);
  assert.equal(editor.canUndo(), false);
});

test("cannot place a solid or hazard on the spawn point", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  const { x, y } = editor.spawn;
  assert.equal(editor.apply("solid", x, y), false);
  assert.equal(editor.apply("hazard", x, y), false);
  assert.equal(editor.tileAt(x, y), TILE.empty);
});

test("moving the spawn clears the tile under it", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.apply("solid", 7, 2);
  assert.equal(editor.apply("spawn", 7, 2), true);
  assert.deepEqual(editor.spawn, { x: 7, y: 2 });
  assert.equal(editor.tileAt(7, 2), TILE.empty);
});

test("a whole drag stroke is undone in one step", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.beginStroke();
  editor.apply("solid", 1, 1);
  editor.apply("solid", 2, 1);
  editor.apply("solid", 3, 1);
  editor.endStroke();

  assert.equal(editor.undo(), true);
  assert.equal(editor.getLevel().rows[1], "..........");
  assert.equal(editor.canUndo(), false);
});

test("a stroke that changes nothing adds no undo step", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.beginStroke();
  editor.apply("erase", 1, 1);
  editor.endStroke();
  assert.equal(editor.canUndo(), false);
});

test("redo restores an undone edit, and a new edit clears redo", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.apply("hazard", 4, 4);
  editor.undo();
  assert.equal(editor.tileAt(4, 4), TILE.empty);
  assert.equal(editor.redo(), true);
  assert.equal(editor.tileAt(4, 4), TILE.hazard);

  editor.undo();
  editor.apply("solid", 0, 0);
  assert.equal(editor.canRedo(), false);
});

test("undo also restores the spawn point", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.apply("spawn", 8, 1);
  editor.undo();
  assert.deepEqual(editor.spawn, { x: 2, y: 3 });
});

test("clear resets the level and can be undone", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.apply("solid", 3, 3);
  editor.clear();
  assert.deepEqual(editor.getLevel(), createBlankLevel(10, 6));
  editor.undo();
  assert.equal(editor.tileAt(3, 3), TILE.solid);
});

test("getLevel returns a copy that cannot change the editor", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  const copy = editor.getLevel();
  copy.rows[0] = "##########";
  copy.spawn.x = 9;
  assert.equal(editor.tileAt(0, 0), TILE.empty);
  assert.equal(editor.spawn.x, 2);
});

test("load replaces the level and clears history", () => {
  const editor = new LevelEditor(createBlankLevel(10, 6));
  editor.apply("solid", 1, 1);
  const other = createBlankLevel(20, 8);
  editor.load(other);
  assert.equal(editor.width, 20);
  assert.equal(editor.height, 8);
  assert.equal(editor.canUndo(), false);
});

// ---------- checkpoints and goal ----------

test("checkpoints can be placed and erased", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  assert.equal(editor.apply("checkpoint", 5, 4), true);
  assert.equal(editor.apply("checkpoint", 9, 4), true);
  assert.equal(editor.checkpointCount, 2);
  assert.equal(editor.apply("erase", 5, 4), true);
  assert.equal(editor.checkpointCount, 1);
  assert.equal(editor.entityAt(5, 4), undefined);
});

test("there is only ever one goal, placing it again moves it", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.apply("goal", 10, 2);
  const goals = editor.entities.filter((e) => e.type === "goal");
  assert.deepEqual(goals, [{ type: "goal", x: 10, y: 2 }]);
});

test("markers clear the tile they are placed on", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.apply("solid", 6, 2);
  editor.apply("checkpoint", 6, 2);
  assert.equal(editor.tileAt(6, 2), TILE.empty);
  assert.equal(editor.entityAt(6, 2)?.type, "checkpoint");
});

test("tiles can't be painted over checkpoints or the goal", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.apply("checkpoint", 6, 2);
  assert.equal(editor.apply("solid", 6, 2), false);
  const goal = editor.goal!;
  assert.equal(editor.apply("hazard", goal.x, goal.y), false);
});

test("spawn and entities never share a cell", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  const { x, y } = editor.spawn;
  assert.equal(editor.apply("checkpoint", x, y), false);
  assert.equal(editor.apply("goal", x, y), false);
  editor.apply("checkpoint", 8, 2);
  assert.equal(editor.apply("spawn", 8, 2), false);
});

test("a goal placed on a checkpoint replaces it", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.apply("checkpoint", 8, 2);
  editor.apply("goal", 8, 2);
  assert.equal(editor.checkpointCount, 0);
  assert.deepEqual(editor.goal, { type: "goal", x: 8, y: 2 });
});

test("undo restores entities", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.apply("goal", 4, 1);
  editor.undo();
  assert.deepEqual(editor.goal, { type: "goal", x: 17, y: 4 });
});

test("levels saved before entities existed still load", () => {
  const old = { formatVersion: 1, tileSize: 16, spawn: { x: 1, y: 1 }, rows: ["....", "####"] };
  const editor = new LevelEditor(old);
  assert.deepEqual(editor.getLevel().entities, []);
  assert.equal(editor.goal, undefined);
});

// ---------- level length ----------

test("growing adds open columns with ground along the bottom", () => {
  const editor = new LevelEditor(createBlankLevel(20, 4));
  assert.equal(editor.resize(30), true);
  assert.equal(editor.width, 30);
  assert.equal(editor.getLevel().rows[0], ".".repeat(30));
  assert.equal(editor.getLevel().rows[3], "#".repeat(30));
});

test("shrinking drops columns and anything placed in them", () => {
  const editor = new LevelEditor(createBlankLevel(40, 6));
  editor.apply("checkpoint", 35, 2);
  assert.equal(editor.resize(30), true);
  assert.equal(editor.width, 30);
  assert.equal(editor.checkpointCount, 0);
  assert.equal(editor.goal, undefined);
});

test("can't shrink past the spawn point", () => {
  const editor = new LevelEditor(createBlankLevel(40, 6));
  editor.apply("spawn", 35, 2);
  assert.equal(editor.resize(30), false);
  assert.equal(editor.width, 40);
});

test("length is kept between the minimum and maximum", () => {
  const editor = new LevelEditor(createBlankLevel(40, 6));
  editor.resize(5);
  assert.equal(editor.width, MIN_COLS);
  editor.resize(MAX_COLS + 500);
  assert.equal(editor.width, MAX_COLS);
});

test("growing during a drag is undone together with the drag", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.beginStroke();
  editor.apply("solid", 18, 2);
  editor.resize(40);
  editor.apply("solid", 19, 2);
  editor.endStroke();
  editor.undo();
  assert.equal(editor.width, 20);
  assert.equal(editor.tileAt(18, 2), TILE.empty);
  assert.equal(editor.canUndo(), false);
});

// ---------- custom art ----------

const ART = "/api/assets/0f8fad5b-d9cb-469f-a165-70867728950e";

test("new levels have no custom art and no assets field", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  assert.deepEqual(editor.assets, {});
  assert.equal("assets" in editor.getLevel(), false);
});

test("custom art can be set and reset per slot", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  assert.equal(editor.setAsset("ground", ART), true);
  assert.equal(editor.setAsset("ground", ART), false);
  assert.deepEqual(editor.getLevel().assets, { ground: ART });

  assert.equal(editor.setAsset("ground", null), true);
  assert.equal("assets" in editor.getLevel(), false);
  assert.equal(editor.setAsset("ground", null), false);
});

test("custom art survives copies, loading, clear and undo", () => {
  const level = createBlankLevel(20, 6);
  level.assets = { player: ART };
  const editor = new LevelEditor(level);
  assert.deepEqual(editor.getLevel().assets, { player: ART });

  editor.apply("solid", 5, 1);
  editor.undo();
  assert.deepEqual(editor.assets, { player: ART });

  editor.apply("solid", 5, 1);
  editor.clear();
  assert.deepEqual(editor.assets, { player: ART });
  assert.equal(editor.tileAt(5, 1), TILE.empty);
});

test("clearing a blank level that only has custom art changes nothing", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.setAsset("spikes", ART);
  editor.clear();
  assert.equal(editor.canUndo(), false);
});

test("changing art is not an undo step", () => {
  const editor = new LevelEditor(createBlankLevel(20, 6));
  editor.setAsset("goal", ART);
  assert.equal(editor.canUndo(), false);
});
