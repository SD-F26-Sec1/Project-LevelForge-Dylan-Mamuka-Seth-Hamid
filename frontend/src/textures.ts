import Phaser from "phaser";
import type { LoadedArt } from "./assetLoader";

/**
 * Procedurally drawn art shared by the editor and the game, so the project
 * still needs no binary image assets. Everything is drawn for a 16px tile and
 * scaled by tileSize / 16.
 */
export const TEX = {
  groundTop: "lf-ground-top",
  ground: "lf-ground",
  spikes: "lf-spikes",
  checkpoint: "lf-checkpoint",
  checkpointActive: "lf-checkpoint-active",
  goal: "lf-goal",
  player: "lf-player",
  stars: "lf-stars",
  hillsFar: "lf-hills-far",
  hillsNear: "lf-hills-near",
} as const;

export const PALETTE = {
  dirt: 0x7a4a2c,
  dirtDark: 0x5e3820,
  dirtLight: 0x93603c,
  dirtEdge: 0x4a2c19,
  grass: 0x4caf50,
  grassLight: 0x7bd67f,
  grassDark: 0x357a38,
  spike: 0xc8ccd6,
  spikeLight: 0xf0f2f6,
  spikeBase: 0x8c2f39,
  pole: 0xd0d4dc,
  poleBase: 0x6b7080,
  checkpointFlag: 0x4aa3ff,
  checkpointActiveFlag: 0x5cd65c,
  gold: 0xf2c14e,
  goldDark: 0xd9a62e,
  ink: 0x1b1f2a,
  white: 0xffffff,
  skyTop: 0x0f1530,
  skyBottom: 0x2b2a52,
  hillsFar: 0x2a3366,
  hillsNear: 0x1e2550,
} as const;

// Fixed "random" speckle positions so every dirt tile looks the same.
export const DARK_SPECKS: [number, number][] = [[2, 7], [9, 9], [5, 12], [12, 13], [13, 6], [7, 4]];
export const LIGHT_SPECKS: [number, number][] = [[4, 9], [11, 11], [1, 13], [8, 14], [14, 9]];

export function createLevelTextures(scene: Phaser.Scene, tileSize: number): void {
  if (scene.textures.exists(TEX.ground)) {
    return;
  }
  const u = tileSize / 16;
  const g = scene.add.graphics();
  const make = (key: string, width: number, height: number, draw: () => void) => {
    g.clear();
    draw();
    g.generateTexture(key, Math.round(width), Math.round(height));
  };
  const rect = (color: number, x: number, y: number, w: number, h: number, alpha = 1) => {
    g.fillStyle(color, alpha);
    g.fillRect(x * u, y * u, w * u, h * u);
  };
  const tri = (color: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
    g.fillStyle(color, 1);
    g.fillTriangle(x1 * u, y1 * u, x2 * u, y2 * u, x3 * u, y3 * u);
  };

  const dirt = () => {
    rect(PALETTE.dirt, 0, 0, 16, 16);
    DARK_SPECKS.forEach(([x, y]) => rect(PALETTE.dirtDark, x, y, 2, 1));
    LIGHT_SPECKS.forEach(([x, y]) => rect(PALETTE.dirtLight, x, y, 1, 1));
    rect(PALETTE.dirtEdge, 0, 15, 16, 1);
  };

  make(TEX.ground, tileSize, tileSize, dirt);

  make(TEX.groundTop, tileSize, tileSize, () => {
    dirt();
    rect(PALETTE.grass, 0, 0, 16, 4);
    rect(PALETTE.grassLight, 0, 0, 16, 1);
    // little tufts hanging over the dirt
    [1, 4, 6, 10, 13].forEach((x) => rect(PALETTE.grass, x, 4, 1, 1));
    [2, 8, 11, 15].forEach((x) => rect(PALETTE.grassDark, x, 4, 1, 2));
  });

  make(TEX.spikes, tileSize, tileSize, () => {
    rect(PALETTE.spikeBase, 0, 13, 16, 3);
    const spikes: [number, number][] = [[0, 5.33], [5.33, 10.67], [10.67, 16]];
    spikes.forEach(([left, right]) => {
      const mid = (left + right) / 2;
      tri(PALETTE.spike, left, 13, mid, 3, right, 13);
      tri(PALETTE.spikeLight, left + 1, 13, mid, 4, mid, 13);
    });
  });

  const flag = (key: string, color: number) =>
    make(key, tileSize, tileSize, () => {
      rect(PALETTE.pole, 3, 1, 2, 14);
      rect(PALETTE.poleBase, 1, 14, 6, 2);
      tri(color, 5, 2, 14, 5, 5, 8);
    });
  flag(TEX.checkpoint, PALETTE.checkpointFlag);
  flag(TEX.checkpointActive, PALETTE.checkpointActiveFlag);

  make(TEX.goal, tileSize, tileSize, () => {
    rect(PALETTE.pole, 2, 2, 2, 13);
    rect(PALETTE.poleBase, 0, 14, 6, 2);
    rect(PALETTE.gold, 1.5, 0, 3, 2);
    // checkered flag, 5 x 3 squares of 2px
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const color = (row + col) % 2 === 0 ? PALETTE.white : PALETTE.ink;
        rect(color, 4 + col * 2.4, 2 + row * 2.4, 2.4, 2.4);
      }
    }
  });

  const playerWidth = Math.round(tileSize * 0.75);
  make(TEX.player, playerWidth, tileSize, () => {
    g.fillStyle(PALETTE.gold, 1);
    g.fillRoundedRect(0, 1 * u, 12 * u, 15 * u, 3 * u);
    rect(PALETTE.goldDark, 1, 12, 10, 3);
    rect(PALETTE.white, 2, 5, 3, 4);
    rect(PALETTE.white, 7, 5, 3, 4);
    rect(PALETTE.ink, 3, 6, 2, 3);
    rect(PALETTE.ink, 8, 6, 2, 3);
  });

  // ---------- backdrop ----------
  make(TEX.stars, 256, 200, () => {
    const stars: [number, number, number][] = [
      [12, 20, 1], [40, 70, 0.6], [77, 12, 0.8], [101, 48, 1], [140, 90, 0.5], [160, 22, 0.9],
      [190, 60, 0.7], [222, 14, 1], [240, 110, 0.6], [58, 130, 0.5], [120, 150, 0.4], [205, 140, 0.5],
      [30, 170, 0.4], [170, 180, 0.3], [88, 100, 0.6],
    ];
    stars.forEach(([x, y, alpha]) => {
      g.fillStyle(PALETTE.white, alpha);
      g.fillRect(x, y, alpha > 0.85 ? 2 : 1, alpha > 0.85 ? 2 : 1);
    });
  });

  const hills = (key: string, color: number, height: number, waves: [number, number, number][]) =>
    make(key, 256, height, () => {
      const points: Phaser.Math.Vector2[] = [new Phaser.Math.Vector2(0, height)];
      for (let x = 0; x <= 256; x += 4) {
        // whole-number frequencies over 256px, so the texture tiles seamlessly
        const y = waves.reduce(
          (sum, [amp, freq, phase]) => sum + amp * Math.sin((x / 256) * Math.PI * 2 * freq + phase),
          height * 0.45,
        );
        points.push(new Phaser.Math.Vector2(x, y));
      }
      points.push(new Phaser.Math.Vector2(256, height));
      g.fillStyle(color, 1);
      g.fillPoints(points, true);
    });
  hills(TEX.hillsFar, PALETTE.hillsFar, 130, [[18, 1, 0.4], [9, 3, 1.3]]);
  hills(TEX.hillsNear, PALETTE.hillsNear, 90, [[14, 2, 2.1], [6, 5, 0.2]]);

  g.destroy();
}

/** A night-sky backdrop with parallax hills. Call update() every frame. */
export interface Backdrop {
  update(camera: Phaser.Cameras.Scene2D.Camera): void;
}

export function addBackdrop(scene: Phaser.Scene): Backdrop {
  const { width, height } = scene.scale;
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(-30);
  sky.fillGradientStyle(PALETTE.skyTop, PALETTE.skyTop, PALETTE.skyBottom, PALETTE.skyBottom, 1);
  sky.fillRect(0, 0, width, height);

  const stars = scene.add.tileSprite(0, 0, width, 200, TEX.stars).setOrigin(0).setScrollFactor(0).setDepth(-29);
  const far = scene.add
    .tileSprite(0, height - 150, width, 130, TEX.hillsFar)
    .setOrigin(0)
    .setScrollFactor(0)
    .setDepth(-28);
  const near = scene.add
    .tileSprite(0, height - 90, width, 90, TEX.hillsNear)
    .setOrigin(0)
    .setScrollFactor(0)
    .setDepth(-27);

  return {
    update(camera) {
      stars.tilePositionX = camera.scrollX * 0.05;
      far.tilePositionX = camera.scrollX * 0.2;
      near.tilePositionX = camera.scrollX * 0.4;
    },
  };
}

/**
 * Texture keys to draw each part of a level with. Levels without custom art
 * use DEFAULT_SKIN, which is the built-in art above.
 */
export interface LevelSkin {
  groundTop: string;
  ground: string;
  spikes: string;
  checkpoint: string;
  checkpointActive: string;
  goal: string;
  player: string;
}

export const DEFAULT_SKIN: LevelSkin = {
  groundTop: TEX.groundTop,
  ground: TEX.ground,
  spikes: TEX.spikes,
  checkpoint: TEX.checkpoint,
  checkpointActive: TEX.checkpointActive,
  goal: TEX.goal,
  player: TEX.player,
};

// Textures are shared by the whole game, so each custom image is added once
// and reused (for example when the player presses R to restart).
const customKeys = new WeakMap<HTMLCanvasElement, string>();
const activeCheckpoints = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
let customKeyCount = 0;

function addCanvasTexture(scene: Phaser.Scene, canvas: HTMLCanvasElement, name: string): string {
  let key = customKeys.get(canvas);
  if (!key) {
    key = `lf-custom-${name}-${customKeyCount++}`;
    customKeys.set(canvas, key);
  }
  if (!scene.textures.exists(key)) {
    scene.textures.addCanvas(key, canvas);
  }
  return key;
}

/** A green-tinted copy of a custom checkpoint, shown once the player touches it. */
function activeCheckpoint(canvas: HTMLCanvasElement): HTMLCanvasElement {
  let active = activeCheckpoints.get(canvas);
  if (!active) {
    active = document.createElement("canvas");
    active.width = canvas.width;
    active.height = canvas.height;
    const context = active.getContext("2d");
    if (context) {
      context.drawImage(canvas, 0, 0);
      context.globalCompositeOperation = "source-atop";
      context.fillStyle = "rgba(92, 214, 92, 0.45)";
      context.fillRect(0, 0, active.width, active.height);
    }
    activeCheckpoints.set(canvas, active);
  }
  return active;
}

/**
 * The skin for a level: custom art where the creator uploaded some, the
 * built-in art everywhere else. Call after createLevelTextures().
 */
export function createSkin(scene: Phaser.Scene, art: LoadedArt = {}): LevelSkin {
  const skin = { ...DEFAULT_SKIN };
  if (art.ground) {
    // One image for all ground, with or without grass on top.
    skin.ground = skin.groundTop = addCanvasTexture(scene, art.ground, "ground");
  }
  if (art.spikes) skin.spikes = addCanvasTexture(scene, art.spikes, "spikes");
  if (art.checkpoint) {
    skin.checkpoint = addCanvasTexture(scene, art.checkpoint, "checkpoint");
    skin.checkpointActive = addCanvasTexture(scene, activeCheckpoint(art.checkpoint), "checkpoint-active");
  }
  if (art.goal) skin.goal = addCanvasTexture(scene, art.goal, "goal");
  if (art.player) skin.player = addCanvasTexture(scene, art.player, "player");
  return skin;
}

/** Grass on top of solid tiles that have open space above them. */
export function solidTexture(tileAbove: string, skin: LevelSkin = DEFAULT_SKIN): string {
  return tileAbove === "#" ? skin.ground : skin.groundTop;
}
