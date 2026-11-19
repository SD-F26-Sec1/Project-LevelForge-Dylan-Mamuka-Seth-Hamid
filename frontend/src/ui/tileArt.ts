import { DARK_SPECKS, LIGHT_SPECKS, PALETTE } from "../textures";
import type { LevelData } from "../level";

/**
 * The game's built-in art redrawn with the plain Canvas API, for page
 * decoration and level thumbnails outside the game. Same palette and the same
 * 16px grid as textures.ts.
 */
const hex = (color: number): string => `#${color.toString(16).padStart(6, "0")}`;

type Painter = (rect: (color: number, x: number, y: number, w: number, h: number) => void,
  ctx: CanvasRenderingContext2D) => void;

function tile(width: number, height: number, paint: Painter): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  paint((color, x, y, w, h) => {
    ctx.fillStyle = hex(color);
    ctx.fillRect(x, y, w, h);
  }, ctx);
  return canvas;
}

const dirt: Painter = (rect) => {
  rect(PALETTE.dirt, 0, 0, 16, 16);
  DARK_SPECKS.forEach(([x, y]) => rect(PALETTE.dirtDark, x, y, 2, 1));
  LIGHT_SPECKS.forEach(([x, y]) => rect(PALETTE.dirtLight, x, y, 1, 1));
  rect(PALETTE.dirtEdge, 0, 15, 16, 1);
};

let cache: Record<"ground" | "groundTop" | "spikes" | "checkpoint" | "goal" | "player", HTMLCanvasElement> | null =
  null;

function tiles() {
  if (cache) return cache;
  const triangle = (ctx: CanvasRenderingContext2D, color: number, points: number[]) => {
    ctx.fillStyle = hex(color);
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    ctx.lineTo(points[2], points[3]);
    ctx.lineTo(points[4], points[5]);
    ctx.fill();
  };
  cache = {
    ground: tile(16, 16, dirt),
    groundTop: tile(16, 16, (rect, ctx) => {
      dirt(rect, ctx);
      rect(PALETTE.grass, 0, 0, 16, 4);
      rect(PALETTE.grassLight, 0, 0, 16, 1);
      [1, 4, 6, 10, 13].forEach((x) => rect(PALETTE.grass, x, 4, 1, 1));
      [2, 8, 11, 15].forEach((x) => rect(PALETTE.grassDark, x, 4, 1, 2));
    }),
    spikes: tile(16, 16, (rect, ctx) => {
      rect(PALETTE.spikeBase, 0, 13, 16, 3);
      [[0, 5.33], [5.33, 10.67], [10.67, 16]].forEach(([left, right]) => {
        triangle(ctx, PALETTE.spike, [left, 13, (left + right) / 2, 3, right, 13]);
      });
    }),
    checkpoint: tile(16, 16, (rect, ctx) => {
      rect(PALETTE.pole, 3, 1, 2, 14);
      rect(PALETTE.poleBase, 1, 14, 6, 2);
      triangle(ctx, PALETTE.checkpointFlag, [5, 2, 14, 5, 5, 8]);
    }),
    goal: tile(16, 16, (rect) => {
      rect(PALETTE.pole, 2, 2, 2, 13);
      rect(PALETTE.poleBase, 0, 14, 6, 2);
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          rect((row + col) % 2 === 0 ? PALETTE.white : PALETTE.ink, 4 + col * 2.4, 2 + row * 2.4, 2.4, 2.4);
        }
      }
    }),
    player: tile(12, 16, (rect, ctx) => {
      ctx.fillStyle = hex(PALETTE.gold);
      ctx.beginPath();
      ctx.roundRect(0, 1, 12, 15, 3);
      ctx.fill();
      rect(PALETTE.goldDark, 1, 12, 10, 3);
      rect(PALETTE.white, 2, 5, 3, 4);
      rect(PALETTE.white, 7, 5, 3, 4);
      rect(PALETTE.ink, 3, 6, 2, 3);
      rect(PALETTE.ink, 8, 6, 2, 3);
    }),
  };
  return cache;
}

/** Puts the grass and dirt tiles in CSS variables so stylesheets can draw ground strips. */
export function installTileCss(): void {
  const { groundTop, ground } = tiles();
  const root = document.documentElement.style;
  root.setProperty("--tile-grass", `url(${groundTop.toDataURL()})`);
  root.setProperty("--tile-dirt", `url(${ground.toDataURL()})`);
}

/** The gold player as an image, for page decoration. */
export function playerImage(): HTMLImageElement {
  const image = new Image(12, 16);
  image.src = tiles().player.toDataURL();
  image.alt = "";
  image.className = "pixel-player";
  return image;
}

/**
 * A 16:9 picture of the start of a level: the first screen's worth of
 * columns, drawn with the built-in art (custom art isn't downloaded for
 * thumbnails).
 */
export function levelThumbnail(level: LevelData): HTMLCanvasElement {
  const art = tiles();
  const size = 16;
  const rows = level.rows.length;
  const cols = Math.max(1, Math.round((rows * 16) / 9));
  const canvas = document.createElement("canvas");
  canvas.width = cols * size;
  canvas.height = rows * size;
  canvas.className = "level-thumbnail";
  const ctx = canvas.getContext("2d")!;

  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, hex(PALETTE.skyTop));
  sky.addColorStop(1, hex(PALETTE.skyBottom));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < rows; y += 1) {
    const row = level.rows[y] ?? "";
    for (let x = 0; x < Math.min(cols, row.length); x += 1) {
      const char = row.charAt(x);
      if (char === "#") {
        const above = y > 0 ? (level.rows[y - 1] ?? "").charAt(x) : ".";
        ctx.drawImage(above === "#" ? art.ground : art.groundTop, x * size, y * size);
      } else if (char === "^") {
        ctx.drawImage(art.spikes, x * size, y * size);
      }
    }
  }

  for (const entity of level.entities ?? []) {
    if (entity.x < cols) {
      ctx.drawImage(entity.type === "goal" ? art.goal : art.checkpoint, entity.x * size, entity.y * size);
    }
  }
  if (level.spawn.x < cols) {
    ctx.drawImage(art.player, level.spawn.x * size + 2, level.spawn.y * size);
  }
  return canvas;
}
