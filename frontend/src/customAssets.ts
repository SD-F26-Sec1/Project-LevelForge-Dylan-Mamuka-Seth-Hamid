import type { AssetSlot, LevelAssets } from "./level";

/**
 * Rules for optional custom level art. Kept free of DOM and Phaser code so it
 * can run under Node's test runner.
 */

/**
 * The slots shown in the editor, in order. "stretch" art fills the whole
 * tile; "contain" art keeps its shape and sits centered on the tile's bottom
 * edge, like the built-in flags and player.
 */
export const ASSET_SLOTS: readonly { slot: AssetSlot; label: string; fit: Fit }[] = [
  { slot: "ground", label: "Ground", fit: "stretch" },
  { slot: "spikes", label: "Spikes", fit: "stretch" },
  { slot: "checkpoint", label: "Checkpoint", fit: "contain" },
  { slot: "goal", label: "Goal", fit: "contain" },
  { slot: "player", label: "Player", fit: "contain" },
];

export type Fit = "stretch" | "contain";

/** Must match levelforge.assets.max-bytes on the backend. */
export const MAX_ASSET_BYTES = 256 * 1024;

export const ACCEPTED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];

/** Only images from our own API, so a level can't load art from any site on the web. */
const ASSET_URI = /^\/api\/assets\/[A-Za-z0-9-]{1,64}$/;

const SLOT_NAMES = new Set<string>(ASSET_SLOTS.map(({ slot }) => slot));

export function isAssetUri(value: unknown): value is string {
  return typeof value === "string" && ASSET_URI.test(value);
}

/**
 * The valid custom art in a level's "assets" field. Unknown slots and bad
 * URIs are dropped. Returns undefined when nothing valid is left, so levels
 * without custom art keep no "assets" field at all.
 */
export function normalizeAssets(raw: unknown): LevelAssets | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return undefined;
  }
  const assets: LevelAssets = {};
  for (const [slot, uri] of Object.entries(raw)) {
    if (SLOT_NAMES.has(slot) && isAssetUri(uri)) {
      assets[slot as AssetSlot] = uri;
    }
  }
  return Object.keys(assets).length > 0 ? assets : undefined;
}

/** Full URL for an asset URI, for example "http://localhost:8080/api/assets/<id>". */
export function assetUrl(apiBase: string, uri: string): string {
  return apiBase.replace(/\/+$/, "") + uri;
}

/** A message explaining why a file can't be uploaded, or null if it looks fine. */
export function uploadProblem(file: { size: number; type: string }): string | null {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return "Choose a PNG, JPEG, GIF or WebP image.";
  }
  if (file.size > MAX_ASSET_BYTES) {
    return `That image is too big. The limit is ${MAX_ASSET_BYTES / 1024} KB.`;
  }
  return null;
}

/** Size in pixels that a slot's art is drawn at. Matches the built-in textures. */
export function slotSize(slot: AssetSlot, tileSize: number): { width: number; height: number } {
  const width = slot === "player" ? Math.round(tileSize * 0.75) : tileSize;
  return { width, height: tileSize };
}

/** Where to draw a source image inside a target box. */
export function fitRect(
  sourceWidth: number,
  sourceHeight: number,
  width: number,
  height: number,
  fit: Fit,
): { x: number; y: number; width: number; height: number } {
  if (fit === "stretch" || sourceWidth <= 0 || sourceHeight <= 0) {
    return { x: 0, y: 0, width, height };
  }
  const scale = Math.min(width / sourceWidth, height / sourceHeight);
  const drawWidth = Math.max(1, Math.round(sourceWidth * scale));
  const drawHeight = Math.max(1, Math.round(sourceHeight * scale));
  return {
    x: Math.floor((width - drawWidth) / 2),
    y: height - drawHeight,
    width: drawWidth,
    height: drawHeight,
  };
}

export function fitFor(slot: AssetSlot): Fit {
  return ASSET_SLOTS.find((entry) => entry.slot === slot)?.fit ?? "stretch";
}
