import type { AssetSlot, EntityType, LevelAssets, LevelData, LevelEntity } from "./level";

/** The tools a creator can pick from the editor palette. */
export type Tool = "solid" | "hazard" | "erase" | "spawn" | "checkpoint" | "goal";

/** Characters used in LevelData.rows for each tile type. */
export const TILE = {
  empty: ".",
  solid: "#",
  hazard: "^",
} as const;

export const DEFAULT_COLS = 40;
export const DEFAULT_ROWS = 21;
export const DEFAULT_TILE_SIZE = 16;

/** Levels can't be shorter than one screen... */
export const MIN_COLS = 20;
/** ...and are capped so a runaway drag can't freeze the browser. */
export const MAX_COLS = 1000;

/** Maximum number of undo steps kept in memory. */
const MAX_HISTORY = 100;

interface Snapshot {
  rows: string[];
  spawn: { x: number; y: number };
  entities: LevelEntity[];
}

/**
 * Builds an empty level: open space with a solid ground row along the bottom,
 * the spawn point on the left and the goal near the right edge, so a new
 * level is playable straight away.
 */
export function createBlankLevel(
  cols: number = DEFAULT_COLS,
  rows: number = DEFAULT_ROWS,
  tileSize: number = DEFAULT_TILE_SIZE,
): LevelData {
  const empty = TILE.empty.repeat(cols);
  const ground = TILE.solid.repeat(cols);
  const grid = Array.from({ length: rows }, (_, y) => (y === rows - 1 ? ground : empty));
  return {
    formatVersion: 1,
    tileSize,
    spawn: { x: 2, y: Math.max(0, rows - 3) },
    rows: grid,
    entities: [{ type: "goal", x: Math.max(0, cols - 3), y: Math.max(0, rows - 2) }],
  };
}

/** Deep copy, so callers can never mutate the editor's internal level. */
export function cloneLevel(level: LevelData): LevelData {
  const copy: LevelData = {
    formatVersion: level.formatVersion,
    tileSize: level.tileSize,
    spawn: { ...level.spawn },
    rows: [...level.rows],
    entities: (level.entities ?? []).map((entity) => ({ ...entity })),
  };
  // Only levels with custom art get an "assets" field.
  if (level.assets && Object.keys(level.assets).length > 0) {
    copy.assets = { ...level.assets };
  }
  return copy;
}

/**
 * All editing logic for a level, with no Phaser dependency so it can be unit
 * tested on its own. EditorScene draws whatever this class holds.
 *
 * Edits are grouped into strokes: everything changed between beginStroke()
 * and endStroke() (one click-and-drag, including any automatic growth of the
 * level) is undone in a single step.
 *
 * Placement rules, so every level stays playable:
 * - The spawn point, checkpoints and the goal never share a cell.
 * - Solid and hazard tiles can't be painted over any of those markers.
 * - Placing a marker on a solid or hazard tile clears that tile.
 * - There is at most one goal; placing it again moves it.
 */
export class LevelEditor {
  private current: LevelData & { entities: LevelEntity[] };
  private readonly undoStack: Snapshot[] = [];
  private readonly redoStack: Snapshot[] = [];
  private strokeStart: Snapshot | null = null;
  private strokeRecorded = false;

  constructor(level: LevelData = createBlankLevel()) {
    this.current = cloneLevel(level) as LevelData & { entities: LevelEntity[] };
  }

  get width(): number {
    return this.current.rows[0]?.length ?? 0;
  }

  get height(): number {
    return this.current.rows.length;
  }

  get tileSize(): number {
    return this.current.tileSize;
  }

  get spawn(): { x: number; y: number } {
    return { ...this.current.spawn };
  }

  get entities(): LevelEntity[] {
    return this.current.entities.map((entity) => ({ ...entity }));
  }

  get goal(): LevelEntity | undefined {
    const goal = this.current.entities.find((entity) => entity.type === "goal");
    return goal ? { ...goal } : undefined;
  }

  /** Custom art URIs by slot. Empty when the level uses the built-in art. */
  get assets(): LevelAssets {
    return { ...this.current.assets };
  }

  /**
   * Sets or removes (uri = null) the custom art for one slot. Art is a level
   * setting rather than an edit, so it isn't part of undo history and Clear
   * keeps it. Returns true if the level changed.
   */
  setAsset(slot: AssetSlot, uri: string | null): boolean {
    if ((this.current.assets?.[slot] ?? null) === uri) {
      return false;
    }
    const next: LevelAssets = { ...this.current.assets };
    if (uri === null) {
      delete next[slot];
    } else {
      next[slot] = uri;
    }
    if (Object.keys(next).length > 0) {
      this.current.assets = next;
    } else {
      delete this.current.assets;
    }
    return true;
  }

  get checkpointCount(): number {
    return this.current.entities.filter((entity) => entity.type === "checkpoint").length;
  }

  /** A copy of the level as it is right now, ready to save or playtest. */
  getLevel(): LevelData {
    return cloneLevel(this.current);
  }

  inBounds(x: number, y: number): boolean {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  tileAt(x: number, y: number): string {
    return this.inBounds(x, y) ? this.current.rows[y].charAt(x) : TILE.empty;
  }

  entityAt(x: number, y: number): LevelEntity | undefined {
    const entity = this.current.entities.find((e) => e.x === x && e.y === y);
    return entity ? { ...entity } : undefined;
  }

  isSpawn(x: number, y: number): boolean {
    return this.current.spawn.x === x && this.current.spawn.y === y;
  }

  /** Starts a new undo step. Call on pointer down. */
  beginStroke(): void {
    this.strokeStart = this.snapshot();
    this.strokeRecorded = false;
  }

  /** Finishes the current undo step. Call on pointer up. */
  endStroke(): void {
    this.strokeStart = null;
    this.strokeRecorded = false;
  }

  /** Applies a tool to one cell. Returns true if the level changed. */
  apply(tool: Tool, x: number, y: number): boolean {
    if (!this.inBounds(x, y)) {
      return false;
    }
    switch (tool) {
      case "spawn":
        return this.placeSpawn(x, y);
      case "checkpoint":
      case "goal":
        return this.placeEntity(tool, x, y);
      case "erase":
        return this.erase(x, y);
      default:
        return this.paintTile(tool === "solid" ? TILE.solid : TILE.hazard, x, y);
    }
  }

  /**
   * Changes how many columns the level has. New columns are open space with
   * ground along the bottom. Shrinking removes anything past the new edge,
   * but never the spawn point. Returns true if the level changed.
   */
  resize(cols: number): boolean {
    const target = Math.max(MIN_COLS, Math.min(MAX_COLS, Math.floor(cols)));
    if (target === this.width || this.current.spawn.x >= target) {
      return false;
    }
    this.recordForUndo();
    const last = this.height - 1;
    this.current.rows = this.current.rows.map((row, y) => {
      if (target < row.length) return row.substring(0, target);
      const fill = y === last ? TILE.solid : TILE.empty;
      return row + fill.repeat(target - row.length);
    });
    this.current.entities = this.current.entities.filter((entity) => entity.x < target);
    return true;
  }

  /** Wipes the level back to a blank one of the same size. Undoable. */
  clear(): void {
    const blank = createBlankLevel(this.width, this.height, this.tileSize);
    if (this.current.assets) {
      blank.assets = { ...this.current.assets };
    }
    if (JSON.stringify(this.getLevel()) === JSON.stringify(blank)) {
      return;
    }
    this.pushUndo(this.snapshot());
    this.current = blank as LevelData & { entities: LevelEntity[] };
  }

  /** Replaces the whole level, for example after loading one from the API. Clears history. */
  load(level: LevelData): void {
    this.current = cloneLevel(level) as LevelData & { entities: LevelEntity[] };
    this.undoStack.length = 0;
    this.redoStack.length = 0;
    this.endStroke();
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  undo(): boolean {
    const previous = this.undoStack.pop();
    if (!previous) {
      return false;
    }
    this.redoStack.push(this.snapshot());
    this.restore(previous);
    return true;
  }

  redo(): boolean {
    const next = this.redoStack.pop();
    if (!next) {
      return false;
    }
    this.undoStack.push(this.snapshot());
    this.restore(next);
    return true;
  }

  // ---------- tools ----------

  private paintTile(char: string, x: number, y: number): boolean {
    if (this.tileAt(x, y) === char || this.hasMarker(x, y)) {
      return false;
    }
    this.recordForUndo();
    this.setTile(x, y, char);
    return true;
  }

  private erase(x: number, y: number): boolean {
    const hasEntity = this.current.entities.some((e) => e.x === x && e.y === y);
    if (this.tileAt(x, y) === TILE.empty && !hasEntity) {
      return false;
    }
    this.recordForUndo();
    this.setTile(x, y, TILE.empty);
    this.removeEntityAt(x, y);
    return true;
  }

  private placeSpawn(x: number, y: number): boolean {
    if (this.entityAt(x, y)) {
      return false;
    }
    if (this.isSpawn(x, y) && this.tileAt(x, y) === TILE.empty) {
      return false;
    }
    this.recordForUndo();
    this.setTile(x, y, TILE.empty);
    this.current.spawn = { x, y };
    return true;
  }

  private placeEntity(type: EntityType, x: number, y: number): boolean {
    if (this.isSpawn(x, y)) {
      return false;
    }
    const existing = this.entityAt(x, y);
    if (existing?.type === type && this.tileAt(x, y) === TILE.empty) {
      return false;
    }
    this.recordForUndo();
    this.setTile(x, y, TILE.empty);
    this.removeEntityAt(x, y);
    if (type === "goal") {
      this.current.entities = this.current.entities.filter((e) => e.type !== "goal");
    }
    this.current.entities.push({ type, x, y });
    return true;
  }

  // ---------- helpers ----------

  private hasMarker(x: number, y: number): boolean {
    return this.isSpawn(x, y) || this.current.entities.some((e) => e.x === x && e.y === y);
  }

  private removeEntityAt(x: number, y: number): void {
    this.current.entities = this.current.entities.filter((e) => e.x !== x || e.y !== y);
  }

  private setTile(x: number, y: number, char: string): void {
    const row = this.current.rows[y];
    this.current.rows[y] = row.substring(0, x) + char + row.substring(x + 1);
  }

  /** Saves the pre-edit state once per stroke (or once per edit when no stroke is open). */
  private recordForUndo(): void {
    if (this.strokeStart) {
      if (!this.strokeRecorded) {
        this.pushUndo(this.strokeStart);
        this.strokeRecorded = true;
      }
      return;
    }
    this.pushUndo(this.snapshot());
  }

  private pushUndo(snapshot: Snapshot): void {
    this.undoStack.push(snapshot);
    if (this.undoStack.length > MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack.length = 0;
  }

  private snapshot(): Snapshot {
    return {
      rows: [...this.current.rows],
      spawn: { ...this.current.spawn },
      entities: this.current.entities.map((entity) => ({ ...entity })),
    };
  }

  private restore(snapshot: Snapshot): void {
    this.current.rows = [...snapshot.rows];
    this.current.spawn = { ...snapshot.spawn };
    this.current.entities = snapshot.entities.map((entity) => ({ ...entity }));
  }
}
