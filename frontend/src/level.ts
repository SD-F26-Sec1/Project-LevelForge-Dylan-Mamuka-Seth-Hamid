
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
  /**
   * Objects placed on top of the tile grid. Optional so older levels without
   * entities still load. A level has at most one goal.
   */
  entities?: LevelEntity[];
  /**
   * Optional custom art uploaded by the creator. Each slot holds a URI from
   * POST /api/assets (for example "/api/assets/<id>"). Any slot that is
   * missing uses the built-in art, so levels without this field look the same.
   */
  assets?: LevelAssets;
}

/** The parts of a level that can use custom art. */
export type AssetSlot = "ground" | "spikes" | "checkpoint" | "goal" | "player";

export type LevelAssets = Partial<Record<AssetSlot, string>>;

export type EntityType = "checkpoint" | "goal";

/** A checkpoint or goal at a grid cell (x = column, y = row). */
export interface LevelEntity {
  type: EntityType;
  x: number;
  y: number;
}

/** Shape of the JSON returned by GET /api/levels/{slug}. */
export interface LevelDocument {
  slug: string;
  name: string;
  data: string;
  /** Set by the server when a logged in user publishes the level. */
  author?: string | null;
  published?: boolean;
  publishedAt?: string | null;
  /** How many times the level was opened in Play. Set by the server. */
  plays?: number;
  /** Number of successful runs that reached the goal. */
  clears?: number;
  /** Fastest successful run in milliseconds, or null before the first clear. */
  bestTimeMs?: number | null;

  /** A JSON array represented as a string.
   * Not a good representation of the data, just a hack */
  ratings: string;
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
