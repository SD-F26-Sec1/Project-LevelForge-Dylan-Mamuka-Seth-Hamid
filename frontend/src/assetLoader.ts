import type { AssetSlot, LevelAssets } from "./level";
import { assetUrl, fitFor, fitRect, normalizeAssets, slotSize } from "./customAssets";

/** Custom art for a level, already scaled to the size the game draws it at. */
export type LoadedArt = Partial<Record<AssetSlot, HTMLCanvasElement>>;

/**
 * Downloads a level's custom art and scales each image to its slot's size.
 * Anything that fails to load (deleted image, server down) is left out, so
 * that part of the level falls back to the built-in art instead of breaking.
 */
export async function loadLevelArt(
  assets: LevelAssets | undefined,
  apiBase: string,
  tileSize: number,
): Promise<{ art: LoadedArt; failed: AssetSlot[] }> {
  const art: LoadedArt = {};
  const failed: AssetSlot[] = [];
  const entries = Object.entries(normalizeAssets(assets) ?? {}) as [AssetSlot, string][];

  await Promise.all(
    entries.map(async ([slot, uri]) => {
      try {
        art[slot] = await loadSlotImage(slot, assetUrl(apiBase, uri), tileSize);
      } catch (error) {
        console.warn(`Custom ${slot} art could not be loaded, using the default.`, error);
        failed.push(slot);
      }
    }),
  );

  return { art, failed };
}

async function loadSlotImage(slot: AssetSlot, url: string, tileSize: number): Promise<HTMLCanvasElement> {
  // fetch + createImageBitmap instead of an <img>, so the canvas is never
  // "tainted" by a cross-origin image and WebGL can still use it.
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Asset request failed (${response.status})`);
  }
  const bitmap = await createImageBitmap(await response.blob());

  const { width, height } = slotSize(slot, tileSize);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas 2D is not available.");
  }
  context.imageSmoothingEnabled = false;
  const box = fitRect(bitmap.width, bitmap.height, width, height, fitFor(slot));
  context.drawImage(bitmap, box.x, box.y, box.width, box.height);
  bitmap.close();

  return canvas;
}
