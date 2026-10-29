
/**
 * The level format shared by the game runtime, the editor and the API.
 * It is intentionally plain JSON so a level can be read, diffed and
 * hand-edited without special tooling.
 */
export interface LevelData {
  formatVersion: number;
  tileSize: number;
  spawn: { x: number; y: number };
  /** One string per row: '#' is solid, '.' is empty, and '^' is a hazard. */
  rows: string[];
}

/** Shape of the JSON returned by GET /api/levels/{slug}. */
export interface LevelDocument {
  slug: string;
  name: string;
  data: string;
}

/**
 * Used only when the backend cannot be reached, so the proof of concept still
 * shows something instead of a blank page.
 */
export const FALLBACK_LEVEL: LevelData = {
  formatVersion: 1,
  tileSize: 16,
  spawn: { x: 2, y: 8 },
  rows: [
    "....................",
    "....................",
    "..........####......",
    "....................",
    "....####............",
    "....................",
    "................###.",
    "....................",
    "....................",
    "####################",
  ],
};
