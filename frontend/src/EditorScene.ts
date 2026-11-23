import Phaser from "phaser";
import type { AssetSlot, LevelAssets, LevelData } from "./level";
import { LevelEditor, MAX_COLS, TILE, createBlankLevel, type Tool } from "./editorModel";
import {
  DEFAULT_SKIN,
  addBackdrop,
  createLevelTextures,
  createSkin,
  solidTexture,
  type Backdrop,
  type LevelSkin,
} from "./textures";
import type { LoadedArt } from "./assetLoader";

const PAN_SPEED = 320;
const WHEEL_SPEED = 0.6;
/** When you paint this close to the right edge, the level grows. */
const GROW_MARGIN = 3;
const GROW_STEP = 20;

const SHORTCUT_TOOLS: Record<string, Tool> = {
  "1": "solid",
  "2": "hazard",
  "3": "erase",
  "4": "spawn",
  "5": "checkpoint",
  "6": "goal",
};

/** Which texture previews each tool under the cursor. */
function toolPreview(tool: Tool, skin: LevelSkin): string | null {
  switch (tool) {
    case "solid":
      return skin.groundTop;
    case "hazard":
      return skin.spikes;
    case "spawn":
      return skin.player;
    case "checkpoint":
      return skin.checkpoint;
    case "goal":
      return skin.goal;
    default:
      return null;
  }
}

/** Events EditorScene emits so the HTML toolbar (and later features) can react. */
export const EditorEvents = {
  LEVEL_CHANGED: "level-changed",
  TOOL_CHANGED: "tool-changed",
  CAMERA_MOVED: "camera-moved",
} as const;

/**
 * The level editor. Click or drag to paint with the selected tool, right-click
 * to erase, scroll with the mouse wheel, arrow keys or a middle-click drag.
 * Painting near the right edge makes the level longer. All editing rules live
 * in LevelEditor; this scene only handles input and drawing.
 *
 * Other features plug in through getLevel() (save, playtest) and loadLevel()
 * (load from the API).
 */
export class EditorScene extends Phaser.Scene {
  private readonly editor: LevelEditor;
  private tool: Tool = "solid";
  /** Custom art currently shown, and the texture keys it maps to. */
  private art: LoadedArt = {};
  private skin: LevelSkin = DEFAULT_SKIN;
  private tiles: (Phaser.GameObjects.Image | null)[][] = [];
  private entityImages: Phaser.GameObjects.Image[] = [];
  private spawnMarker!: Phaser.GameObjects.Image;
  private hover!: Phaser.GameObjects.Rectangle;
  private ghost!: Phaser.GameObjects.Image;
  private gridLines!: Phaser.GameObjects.Graphics;
  private backdrop!: Backdrop;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private painting = false;
  private panning: { pointerX: number; scrollX: number } | null = null;
  private strokeTool: Tool = "solid";
  private lastCell: { x: number; y: number } | null = null;
  private lastScrollX = Number.NaN;
  private lastMaxScroll = Number.NaN;
  private markReady!: () => void;
  /** Resolves once the scene has been created and can load levels. */
  readonly ready = new Promise<void>((resolve) => {
    this.markReady = resolve;
  });

  constructor(level: LevelData = createBlankLevel()) {
    super("editor");
    this.editor = new LevelEditor(level);
  }

  create(): void {
    const size = this.editor.tileSize;
    createLevelTextures(this, size);
    this.skin = createSkin(this, this.art);
    this.backdrop = addBackdrop(this);

    this.gridLines = this.add.graphics().setDepth(1);
    this.spawnMarker = this.add.image(0, 0, this.skin.player).setDepth(4);
    this.ghost = this.add.image(0, 0, this.skin.groundTop).setAlpha(0.5).setDepth(5).setVisible(false);
    this.hover = this.add
      .rectangle(0, 0, size, size)
      .setStrokeStyle(1, 0xffffff, 0.9)
      .setDepth(6)
      .setVisible(false);

    this.renderAll();
    this.setupCamera();
    this.setupInput();
    this.markReady();
  }

  update(_time: number, delta: number): void {
    const cam = this.cameras.main;
    const step = (PAN_SPEED * delta) / 1000;
    if (this.cursors.left.isDown) cam.scrollX -= step;
    if (this.cursors.right.isDown) cam.scrollX += step;

    this.backdrop.update(cam);
    // Also fires when the level gets longer or shorter, so the scroll bar's range stays right.
    const max = this.maxScroll();
    if (cam.scrollX !== this.lastScrollX || max !== this.lastMaxScroll) {
      this.lastScrollX = cam.scrollX;
      this.lastMaxScroll = max;
      this.events.emit(EditorEvents.CAMERA_MOVED, cam.scrollX, max);
    }
  }

  // ---------- public API used by the toolbar and other features ----------

  getTool(): Tool {
    return this.tool;
  }

  setTool(tool: Tool): void {
    this.tool = tool;
    this.refreshGhost();
    this.events.emit(EditorEvents.TOOL_CHANGED, tool);
  }

  /** A copy of the level being edited, ready to save or playtest. */
  getLevel(): LevelData {
    return this.editor.getLevel();
  }

  /** A snapshot of the custom art currently loaded in the editor (for playtesting). */
  getArt(): LoadedArt {
    return { ...this.art };
  }

  /**
   * Freezes editing while a playtest runs on top of the editor. The arrow
   * keys, Ctrl/Cmd+Z and the tool keys reach every listener on the page, so
   * without this a playtest would also scroll, undo or switch tools here.
   * The editor keeps drawing, so it stays visible behind the playtest.
   *
   * The editor's keyboard also has to be switched off: it captures the arrow
   * keys and Space (calls preventDefault on them), and Phaser ignores key
   * events that were already prevented, so the playtest game never saw them
   * and the player could not move or jump.
   */
  pauseEditing(): void {
    this.scene.pause();
    const keyboard = this.game.input.keyboard;
    if (keyboard) keyboard.enabled = false;
  }

  /** Undoes pauseEditing(). Keys released during the playtest are reset so none stay held. */
  resumeEditing(): void {
    const keyboard = this.game.input.keyboard;
    if (keyboard) keyboard.enabled = true;
    this.input.keyboard?.resetKeys();
    this.scene.resume();
  }

  /**
   * Replaces the level in the editor, for example one loaded from the API.
   * `art` is the level's custom art, already downloaded; leave it out to use
   * the built-in art.
   */
  loadLevel(level: LevelData, art: LoadedArt = {}): void {
    this.editor.load(level);
    this.art = { ...art };
    this.skin = createSkin(this, this.art);
    this.renderAll();
    this.refreshGhost();
    this.setupCamera();
    this.emitChanged();
  }

  /** Custom art URIs for the level being edited, by slot. */
  getAssets(): LevelAssets {
    return this.editor.assets;
  }

  /**
   * Uses an uploaded image for one part of the level (uri and canvas from
   * the upload), or goes back to the built-in art when uri is null.
   */
  setCustomArt(slot: AssetSlot, uri: string | null, canvas?: HTMLCanvasElement): void {
    this.editor.setAsset(slot, uri);
    const art = { ...this.art };
    if (uri !== null && canvas) {
      art[slot] = canvas;
    } else {
      delete art[slot];
    }
    this.art = art;
    this.skin = createSkin(this, art);
    this.renderAll();
    this.refreshGhost();
    this.emitChanged();
  }

  /** Applies the currently selected tool to one cell. */
  placeTile(x: number, y: number): boolean {
    return this.applyAt(this.tool, x, y);
  }

  eraseTile(x: number, y: number): boolean {
    return this.applyAt("erase", x, y);
  }

  undo(): void {
    if (this.editor.undo()) this.afterBigChange();
  }

  redo(): void {
    if (this.editor.redo()) this.afterBigChange();
  }

  clearLevel(): void {
    this.editor.clear();
    this.afterBigChange();
  }

  /** Sets the level length in columns. Returns false if it couldn't change. */
  resizeLevel(cols: number): boolean {
    if (!this.editor.resize(cols)) return false;
    this.afterBigChange();
    return true;
  }

  canUndo(): boolean {
    return this.editor.canUndo();
  }

  canRedo(): boolean {
    return this.editor.canRedo();
  }

  /** Summary for the toolbar's info line. */
  getStats(): { columns: number; checkpoints: number; hasGoal: boolean } {
    return {
      columns: this.editor.width,
      checkpoints: this.editor.checkpointCount,
      hasGoal: this.editor.goal !== undefined,
    };
  }

  scrollToX(scrollX: number): void {
    this.cameras.main.scrollX = Phaser.Math.Clamp(scrollX, 0, this.maxScroll());
  }

  maxScroll(): number {
    return Math.max(0, this.editor.width * this.editor.tileSize - this.scale.width);
  }

  // ---------- input ----------

  private setupInput(): void {
    this.input.mouse?.disableContextMenu();
    this.cursors = this.input.keyboard!.createCursorKeys();

    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.middleButtonDown()) {
        this.panning = { pointerX: pointer.x, scrollX: this.cameras.main.scrollX };
        return;
      }
      this.painting = true;
      this.strokeTool = pointer.rightButtonDown() ? "erase" : this.tool;
      this.lastCell = null;
      this.editor.beginStroke();
      this.paintAt(pointer);
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (this.panning) {
        this.scrollToX(this.panning.scrollX - (pointer.x - this.panning.pointerX));
        return;
      }
      this.updateHover(pointer);
      const dragTool = this.strokeTool !== "spawn" && this.strokeTool !== "goal";
      if (this.painting && pointer.isDown && dragTool) {
        this.paintAt(pointer);
      }
    });

    const stopPointer = () => {
      this.panning = null;
      if (!this.painting) return;
      this.painting = false;
      this.lastCell = null;
      this.editor.endStroke();
    };
    this.input.on("pointerup", stopPointer);
    this.input.on("pointerupoutside", stopPointer);
    this.input.on("gameout", () => {
      this.hover.setVisible(false);
      this.ghost.setVisible(false);
    });

    this.input.on(
      "wheel",
      (_pointer: Phaser.Input.Pointer, _objects: unknown, deltaX: number, deltaY: number) => {
        const delta = Math.abs(deltaX) > Math.abs(deltaY) ? deltaX : deltaY;
        this.scrollToX(this.cameras.main.scrollX + delta * WHEEL_SPEED);
      },
    );

    // Shortcuts use a plain DOM listener rather than Phaser key events, which
    // fired twice for Ctrl/Cmd combinations. Typing in a text field is ignored.
    const onKeyDown = (event: KeyboardEvent) => this.handleShortcut(event);
    window.addEventListener("keydown", onKeyDown);
    // SHUTDOWN covers a scene restart, DESTROY covers leaving the editor page.
    const removeShortcuts = () => window.removeEventListener("keydown", onKeyDown);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, removeShortcuts);
    this.events.once(Phaser.Scenes.Events.DESTROY, removeShortcuts);
  }

  private handleShortcut(event: KeyboardEvent): void {
    // Paused during a playtest (see pauseEditing).
    if (!this.sys.isActive()) return;

    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) {
      return;
    }

    const key = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) this.redo();
        else this.undo();
      } else if (key === "y") {
        event.preventDefault();
        this.redo();
      }
      return;
    }

    const tool = SHORTCUT_TOOLS[event.key];
    if (tool && !event.altKey) {
      this.setTool(tool);
    }
  }

  private pointerToCell(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    const world = pointer.positionToCamera(this.cameras.main) as Phaser.Math.Vector2;
    const size = this.editor.tileSize;
    return { x: Math.floor(world.x / size), y: Math.floor(world.y / size) };
  }

  private paintAt(pointer: Phaser.Input.Pointer): void {
    const cell = this.pointerToCell(pointer);
    if (this.lastCell && this.lastCell.x === cell.x && this.lastCell.y === cell.y) {
      return;
    }
    this.lastCell = cell;
    this.applyAt(this.strokeTool, cell.x, cell.y);
  }

  private applyAt(tool: Tool, x: number, y: number): boolean {
    const changed = this.editor.apply(tool, x, y);
    if (!changed) return false;

    // A tile change can add or remove the grass on the tile below it.
    this.renderCell(x, y);
    this.renderCell(x, y + 1);
    this.renderMarkers();

    if (tool !== "erase" && x >= this.editor.width - GROW_MARGIN && this.editor.width < MAX_COLS) {
      // Growing during a stroke is part of the same undo step.
      this.editor.resize(this.editor.width + GROW_STEP);
      this.renderAll();
      this.setupCamera();
    }
    this.emitChanged();
    return true;
  }

  private updateHover(pointer: Phaser.Input.Pointer): void {
    const { x, y } = this.pointerToCell(pointer);
    if (!this.editor.inBounds(x, y)) {
      this.hover.setVisible(false);
      this.ghost.setVisible(false);
      return;
    }
    const size = this.editor.tileSize;
    const px = x * size + size / 2;
    const py = y * size + size / 2;
    this.hover.setPosition(px, py).setVisible(true);
    this.ghost.setPosition(px, py);
    this.refreshGhost();
  }

  private refreshGhost(): void {
    if (!this.ghost || !this.hover) return;
    const preview = toolPreview(this.tool, this.skin);
    this.hover.setStrokeStyle(1, this.tool === "erase" ? 0xff6b6b : 0xffffff, 0.9);
    if (preview) this.ghost.setTexture(preview);
    this.ghost.setVisible(preview !== null && this.hover.visible);
  }

  // ---------- drawing ----------

  private afterBigChange(): void {
    this.renderAll();
    this.setupCamera();
    this.emitChanged();
  }

  private renderAll(): void {
    this.tiles.flat().forEach((tile) => tile?.destroy());
    this.tiles = Array.from({ length: this.editor.height }, () =>
      Array<Phaser.GameObjects.Image | null>(this.editor.width).fill(null),
    );
    for (let y = 0; y < this.editor.height; y += 1) {
      for (let x = 0; x < this.editor.width; x += 1) {
        this.renderCell(x, y);
      }
    }
    this.drawGrid();
    this.renderMarkers();
  }

  private renderCell(x: number, y: number): void {
    if (!this.editor.inBounds(x, y)) return;
    this.tiles[y][x]?.destroy();
    this.tiles[y][x] = null;

    const char = this.editor.tileAt(x, y);
    let key: string | null = null;
    if (char === TILE.solid) key = solidTexture(this.editor.tileAt(x, y - 1), this.skin);
    else if (char === TILE.hazard) key = this.skin.spikes;
    if (!key) return;

    const size = this.editor.tileSize;
    this.tiles[y][x] = this.add.image(x * size + size / 2, y * size + size / 2, key).setDepth(2);
  }

  /** Spawn, checkpoints and goal. There are only a few, so redraw them all. */
  private renderMarkers(): void {
    const size = this.editor.tileSize;
    const center = (n: number) => n * size + size / 2;

    this.entityImages.forEach((image) => image.destroy());
    this.entityImages = this.editor.entities.map((entity) =>
      this.add
        .image(center(entity.x), center(entity.y), entity.type === "goal" ? this.skin.goal : this.skin.checkpoint)
        .setDepth(3),
    );

    const { x, y } = this.editor.spawn;
    this.spawnMarker.setTexture(this.skin.player).setPosition(center(x), center(y));
  }

  private drawGrid(): void {
    const size = this.editor.tileSize;
    const widthPx = this.editor.width * size;
    const heightPx = this.editor.height * size;
    this.gridLines.clear();
    this.gridLines.lineStyle(1, 0xffffff, 0.07);
    for (let x = 0; x <= this.editor.width; x += 1) {
      this.gridLines.lineBetween(x * size, 0, x * size, heightPx);
    }
    for (let y = 0; y <= this.editor.height; y += 1) {
      this.gridLines.lineBetween(0, y * size, widthPx, y * size);
    }
    // Brighter line every 10 columns to help judge distance in long levels.
    this.gridLines.lineStyle(1, 0xffffff, 0.16);
    for (let x = 10; x < this.editor.width; x += 10) {
      this.gridLines.lineBetween(x * size, 0, x * size, heightPx);
    }
  }

  private setupCamera(): void {
    const size = this.editor.tileSize;
    this.cameras.main.setBounds(0, 0, this.editor.width * size, Math.max(this.editor.height * size, this.scale.height));
    this.scrollToX(this.cameras.main.scrollX);
  }

  private emitChanged(): void {
    this.events.emit(EditorEvents.LEVEL_CHANGED);
  }
}
