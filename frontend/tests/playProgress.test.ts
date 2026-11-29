// Unit tests for checkpoint, respawn and goal rules. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { PlayProgress } from "../src/playProgress.ts";

test("respawns at the spawn point before any checkpoint", () => {
  const run = new PlayProgress({ x: 2, y: 18 });
  assert.deepEqual(run.die(), { x: 2, y: 18 });
  assert.equal(run.deaths, 1);
});

test("touching a checkpoint moves the respawn point", () => {
  const run = new PlayProgress({ x: 2, y: 18 });
  assert.equal(run.touchCheckpoint(20, 15), true);
  assert.deepEqual(run.die(), { x: 20, y: 15 });
  assert.equal(run.isActive(20, 15), true);
});

test("touching the active checkpoint again changes nothing", () => {
  const run = new PlayProgress({ x: 2, y: 18 });
  run.touchCheckpoint(20, 15);
  assert.equal(run.touchCheckpoint(20, 15), false);
});

test("the most recently touched checkpoint is the active one", () => {
  const run = new PlayProgress({ x: 2, y: 18 });
  run.touchCheckpoint(20, 15);
  run.touchCheckpoint(40, 10);
  assert.equal(run.isActive(20, 15), false);
  assert.equal(run.isActive(40, 10), true);
  assert.equal(run.hasTouched(20, 15), true);
  assert.deepEqual(run.respawnPoint, { x: 40, y: 10 });
});

test("reaching the goal completes the run only once", () => {
  const run = new PlayProgress({ x: 0, y: 0 }, 1000);
  assert.equal(run.reachGoal(13500), true);
  assert.equal(run.reachGoal(20000), false);
  assert.equal(run.completed, true);
  assert.equal(run.elapsedSeconds(99999), 12.5);
});

test("nothing changes after the level is complete", () => {
  const run = new PlayProgress({ x: 0, y: 0 });
  run.reachGoal(5000);
  assert.equal(run.touchCheckpoint(5, 5), false);
  run.die();
  assert.equal(run.deaths, 0);
});

test("elapsed time keeps counting until the goal", () => {
  const run = new PlayProgress({ x: 0, y: 0 }, 2000);
  assert.equal(run.elapsedSeconds(4500), 2.5);
});

test("without a start time the clock starts on the first reading", () => {
  // A new Phaser game reports time 0 in create() and the page's age on the
  // first frame, so the run must not start counting from 0.
  const run = new PlayProgress({ x: 0, y: 0 });
  assert.equal(run.elapsedSeconds(180000), 0);
  assert.equal(run.elapsedSeconds(183500), 3.5);
  assert.equal(run.reachGoal(190000), true);
  assert.equal(run.elapsedSeconds(250000), 10);
});
