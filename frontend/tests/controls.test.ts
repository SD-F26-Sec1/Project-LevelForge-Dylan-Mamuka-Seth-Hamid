// Unit tests for keyboard and controller input. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  STICK_DEADZONE,
  padSnapshot,
  readControls,
  type KeySnapshot,
  type PadSnapshot,
} from "../src/controls.ts";

const NO_KEYS: KeySnapshot = { left: false, right: false, up: false, space: false };
const IDLE_PAD: PadSnapshot = { stickX: 0, dpadLeft: false, dpadRight: false, dpadUp: false, a: false };

test("keyboard works the same as before without a controller", () => {
  assert.deepEqual(readControls(NO_KEYS, null), { move: 0, jump: false });
  assert.deepEqual(readControls({ ...NO_KEYS, left: true }, null), { move: -1, jump: false });
  assert.deepEqual(readControls({ ...NO_KEYS, right: true }, null), { move: 1, jump: false });
  // Holding both arrows moves left, like the old if/else did.
  assert.equal(readControls({ ...NO_KEYS, left: true, right: true }, null).move, -1);
  assert.equal(readControls({ ...NO_KEYS, up: true }, null).jump, true);
  assert.equal(readControls({ ...NO_KEYS, space: true }, null).jump, true);
});

test("the d-pad moves the player", () => {
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, dpadLeft: true }).move, -1);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, dpadRight: true }).move, 1);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, dpadLeft: true, dpadRight: true }).move, 0);
});

test("the stick moves the player once it passes the deadzone", () => {
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: -1 }).move, -1);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: 0.8 }).move, 1);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: STICK_DEADZONE }).move, 1);
});

test("small stick drift does not move the player", () => {
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: 0.2 }).move, 0);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: -0.2 }).move, 0);
});

test("the d-pad wins over the stick", () => {
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: 1, dpadLeft: true }).move, -1);
});

test("A and d-pad up jump", () => {
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, a: true }).jump, true);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, dpadUp: true }).jump, true);
  assert.equal(readControls(NO_KEYS, IDLE_PAD).jump, false);
});

test("keyboard direction wins when both are used", () => {
  assert.equal(readControls({ ...NO_KEYS, right: true }, { ...IDLE_PAD, stickX: -1 }).move, 1);
  assert.equal(readControls(NO_KEYS, { ...IDLE_PAD, stickX: -1 }).move, -1);
});

test("padSnapshot ignores missing or disconnected controllers", () => {
  const pad = { connected: true, leftStick: { x: 0.5 }, left: false, right: true, up: false, A: true };
  assert.equal(padSnapshot(undefined), null);
  assert.equal(padSnapshot(null), null);
  assert.equal(padSnapshot({ ...pad, connected: false }), null);
  assert.deepEqual(padSnapshot(pad), { stickX: 0.5, dpadLeft: false, dpadRight: true, dpadUp: false, a: true });
});
