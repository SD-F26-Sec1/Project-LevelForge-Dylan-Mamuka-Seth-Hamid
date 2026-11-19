import Phaser from "phaser";

/** Size the game draws at. The canvas is scaled up to fill its frame on screen. */
export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;

/** Starts a Phaser game inside `parent`, scaled to fit it (crisp pixels, no blur). */
export function createGame(parent: HTMLElement, scene: Phaser.Scene): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: "#1d2230",
    pixelArt: true,
    // Lets PlayScene read game controllers (see controls.ts).
    input: { gamepad: true },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 900 },
        debug: false,
      },
    },
    scene,
  });
}
