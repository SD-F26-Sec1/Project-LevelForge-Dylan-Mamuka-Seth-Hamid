import Phaser from "phaser";
import type { LevelData } from "./level";
import { addBackdrop, createLevelTextures, createSkin, solidTexture, type Backdrop, type LevelSkin } from "./textures";
import type { LoadedArt } from "./assetLoader";
import { Checkpoint, createEntity, type Entity, type PlayContext } from "./entities";
import { PlayProgress } from "./playProgress";
import { STANDARD_BUTTONS, padSnapshot, readControls } from "./controls";
import { PLAYTEST_BEATEN } from "./publishGate";

const MOVE_SPEED = 160;
const JUMP_VELOCITY = -330;

/**
 * Renders a level document and lets the player run and jump around it.
 *
 * - Spikes and falling out of the level send the player back to the last
 *   checkpoint they touched (or the spawn point).
 * - Arrow keys or a game controller move and jump (see controls.ts).
 * - Checkpoints and the goal are Entity objects that react in onTouch().
 * - Reaching the goal ends the run and shows the time and death count.
 * - R restarts the level at any time.
 * - Custom art the creator uploaded (if any) replaces the built-in art.
 */
export class PlayScene extends Phaser.Scene implements PlayContext {
  private readonly level: LevelData;
  private readonly art: LoadedArt;
  private readonly onBeaten: ((level: LevelData) => void) | undefined;
  private readonly onClear: ((timeMs: number) => void) | undefined;
  private readonly onRunStart: (() => void) | undefined;
  private skin!: LevelSkin;
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private levelHeightPx = 0;
  private backdrop!: Backdrop;
  private progress!: PlayProgress;
  private entities: Entity[] = [];
  private hud!: Phaser.GameObjects.Text;

  constructor(
    level: LevelData,
    art: LoadedArt = {},
    onBeaten?: (level: LevelData) => void,
    onClear?: (timeMs: number) => void,
    onRunStart?: () => void,
  ) {
    super("play");
    this.level = level;
    this.art = art;
    this.onBeaten = onBeaten;
    this.onClear = onClear;
    this.onRunStart = onRunStart;
  }

  create(): void {
    // create() runs again on every restart (R or Start), so each run is reported.
    this.onRunStart?.();
    const tileSize = this.level.tileSize;
    const widthPx = this.level.rows[0].length * tileSize;
    this.levelHeightPx = this.level.rows.length * tileSize;
    // The clock starts on the first frame (see PlayProgress), not here.
    this.progress = new PlayProgress(this.level.spawn);

    createLevelTextures(this, tileSize);
    this.skin = createSkin(this, this.art);
    this.backdrop = addBackdrop(this);

    const solids = this.physics.add.staticGroup();
    const hazards = this.physics.add.staticGroup();

    this.level.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        const tileX = x * tileSize + tileSize / 2;
        const tileY = y * tileSize + tileSize / 2;

        if (row.charAt(x) === "#") {
          const above = y > 0 ? this.level.rows[y - 1].charAt(x) : ".";
          solids.create(tileX, tileY, solidTexture(above, this.skin));
        } else if (row.charAt(x) === "^") {
          hazards.create(tileX, tileY, this.skin.spikes);
        }
      }
    });

    this.entities = (this.level.entities ?? []).map((data) => createEntity(this, data, tileSize, this.skin));

    const start = this.cellToPlayerPosition(this.level.spawn);
    this.player = this.physics.add.sprite(start.x, start.y, this.skin.player).setDepth(5);

    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, solids);

    this.physics.add.overlap(this.player, hazards, () => {
      this.respawn();
    });

    this.entities.forEach((entity) => {
      this.physics.add.overlap(this.player, entity.sprite, () => entity.onTouch(this));
    });

    // No floor on the world bounds, so falling into a pit leaves the level
    // and triggers a respawn instead of landing on an invisible floor.
    this.physics.world.setBounds(0, 0, widthPx, this.levelHeightPx);
    this.physics.world.setBoundsCollision(true, true, true, false);
    this.cameras.main.setBounds(0, 0, widthPx, this.levelHeightPx);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.input.keyboard!.on("keydown-R", () => this.scene.restart());
    // gamepad is only set when the game config turns gamepad input on.
    this.input.gamepad?.on(
      Phaser.Input.Gamepad.Events.BUTTON_DOWN,
      (_pad: Phaser.Input.Gamepad.Gamepad, button: Phaser.Input.Gamepad.Button) => {
        if (button.index === STANDARD_BUTTONS.start) this.scene.restart();
      },
    );

    this.hud = this.add
      .text(8, 6, "", { fontFamily: "system-ui, sans-serif", fontSize: "12px", color: "#e6e8ee" })
      .setScrollFactor(0)
      .setDepth(20)
      .setShadow(1, 1, "#000000", 0);
  }

  update(): void {
    this.backdrop.update(this.cameras.main);
    this.updateHud();

    if (this.progress.completed) {
      return;
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;

    const controls = readControls(
      {
        left: this.cursors.left.isDown,
        right: this.cursors.right.isDown,
        up: this.cursors.up.isDown,
        space: this.cursors.space.isDown,
      },
      padSnapshot(this.activePad()),
    );

    this.player.setVelocityX(controls.move * MOVE_SPEED);

    if (controls.jump && body.blocked.down) {
      this.player.setVelocityY(JUMP_VELOCITY);
    }

    if (this.player.y > this.levelHeightPx) {
      this.respawn();
    }
  }

  // ---------- PlayContext, called by entities ----------

  activateCheckpoint(checkpoint: Checkpoint): boolean {
    if (!this.progress.touchCheckpoint(checkpoint.x, checkpoint.y)) {
      return false;
    }
    // Only one checkpoint is active at a time.
    this.entities.forEach((entity) => {
      if (entity instanceof Checkpoint && entity !== checkpoint) entity.deactivate();
    });
    return true;
  }

  completeLevel(): void {
    if (!this.progress.reachGoal(this.time.now)) {
      return;
    }
    this.player.setVelocity(0, 0);
    (this.player.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.onClear?.(Math.round(this.progress.elapsedSeconds(this.time.now) * 1000));
    // Notify the editor's publish gate that this level was beaten.
    if (this.onBeaten) {
      this.onBeaten(this.level);
    } else {
      // In standalone play mode, emit on the global game event bus.
      this.game.events.emit(PLAYTEST_BEATEN, this.level);
    }
    this.showCompleteBanner();
  }

  // ---------- helpers ----------

  private respawn(): void {
    if (this.progress.completed) return;
    const point = this.cellToPlayerPosition(this.progress.die());
    this.player.setVelocity(0, 0);
    this.player.setPosition(point.x, point.y);
    this.cameras.main.flash(120, 224, 82, 82);
  }

  /** The first connected controller, if any. Browsers only report one after a button is pressed. */
  private activePad(): Phaser.Input.Gamepad.Gamepad | undefined {
    return this.input.gamepad?.getAll().find((pad) => pad.connected);
  }

  private restartHint(): string {
    return this.activePad() ? "R or Start" : "R";
  }

  private cellToPlayerPosition(cell: { x: number; y: number }): { x: number; y: number } {
    const tileSize = this.level.tileSize;
    return { x: cell.x * tileSize + tileSize / 2, y: cell.y * tileSize };
  }

  private updateHud(): void {
    const seconds = this.progress.elapsedSeconds(this.time.now).toFixed(1);
    const hasGoal = (this.level.entities ?? []).some((e) => e.type === "goal");
    const goalHint = hasGoal ? "" : "   (this level has no goal)";
    this.hud.setText(`Time ${seconds}s   Deaths ${this.progress.deaths}   ${this.restartHint()} to restart${goalHint}`);
  }

  private showCompleteBanner(): void {
    const { width, height } = this.scale;
    const seconds = this.progress.elapsedSeconds(this.time.now).toFixed(1);
    const deaths = this.progress.deaths;

    const panel = this.add
      .rectangle(width / 2, height / 2, 300, 110, 0x12151d, 0.88)
      .setStrokeStyle(2, 0xf2c14e)
      .setScrollFactor(0)
      .setDepth(30);
    const title = this.add
      .text(width / 2, height / 2 - 22, "Level complete!", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "24px",
        fontStyle: "bold",
        color: "#f2c14e",
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31);
    const details = this.add
      .text(
        width / 2,
        height / 2 + 18,
        `${seconds}s · ${deaths} death${deaths === 1 ? "" : "s"}\nPress ${this.restartHint()} to play again`,
        { fontFamily: "system-ui, sans-serif", fontSize: "14px", color: "#e6e8ee", align: "center" },
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(31);

    this.tweens.add({
      targets: [panel, title, details],
      scale: { from: 0.8, to: 1 },
      alpha: { from: 0, to: 1 },
      duration: 250,
      ease: "Back.Out",
    });
  }
}
