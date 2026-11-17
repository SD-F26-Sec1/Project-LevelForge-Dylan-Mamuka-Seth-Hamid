/**
 * Turns keyboard and controller input into what the player should do this
 * frame. Kept free of Phaser and DOM code so it can run under Node's test
 * runner; PlayScene passes in plain snapshots of the keys and the gamepad.
 *
 * Controller layout (the browser's "standard" gamepad mapping, which Xbox,
 * PlayStation and Switch Pro controllers all use):
 * - Left stick or d-pad: move
 * - A (Cross on PlayStation, B on Switch) or d-pad up: jump
 * - Start (Options / +): restart
 */

/** Button numbers in the standard gamepad mapping. */
export const STANDARD_BUTTONS = {
  a: 0,
  start: 9,
} as const;

/** How far the stick has to be pushed before the player moves, so a worn stick doesn't drift. */
export const STICK_DEADZONE = 0.35;

export interface KeySnapshot {
  left: boolean;
  right: boolean;
  up: boolean;
  space: boolean;
}

export interface PadSnapshot {
  /** Left stick, from -1 (left) to 1 (right). */
  stickX: number;
  dpadLeft: boolean;
  dpadRight: boolean;
  dpadUp: boolean;
  a: boolean;
}

export interface Controls {
  /** -1 to move left, 1 to move right, 0 to stand still. */
  move: -1 | 0 | 1;
  jump: boolean;
}

/** The parts of a Phaser gamepad this module reads. */
export interface GamepadLike {
  connected: boolean;
  leftStick: { x: number };
  left: boolean;
  right: boolean;
  up: boolean;
  A: boolean;
}

/** A plain copy of a gamepad's state, or null if there is no connected pad. */
export function padSnapshot(pad: GamepadLike | null | undefined): PadSnapshot | null {
  if (!pad || !pad.connected) {
    return null;
  }
  return {
    stickX: pad.leftStick.x,
    dpadLeft: pad.left,
    dpadRight: pad.right,
    dpadUp: pad.up,
    a: pad.A,
  };
}

function padDirection(pad: PadSnapshot): -1 | 0 | 1 {
  // The d-pad wins over the stick when both are used.
  if (pad.dpadLeft && !pad.dpadRight) return -1;
  if (pad.dpadRight && !pad.dpadLeft) return 1;
  if (pad.stickX <= -STICK_DEADZONE) return -1;
  if (pad.stickX >= STICK_DEADZONE) return 1;
  return 0;
}

/**
 * Keyboard and controller work at the same time. If the keyboard is moving
 * the player, it wins; otherwise the controller decides.
 */
export function readControls(keys: KeySnapshot, pad: PadSnapshot | null): Controls {
  let move: -1 | 0 | 1 = 0;
  if (keys.left) {
    move = -1;
  } else if (keys.right) {
    move = 1;
  } else if (pad) {
    move = padDirection(pad);
  }

  const jump = keys.up || keys.space || (pad !== null && (pad.a || pad.dpadUp));
  return { move, jump };
}
