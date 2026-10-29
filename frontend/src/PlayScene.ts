
import Phaser from "phaser";
import type { LevelData } from "./level";

const MOVE_SPEED = 160;
const JUMP_VELOCITY = -330;

/**
 * Renders a level document and lets the player run and jump around it.
 * Tiles are drawn as generated textures so the proof of concept needs no
 * binary art assets.
 */
export class PlayScene extends Phaser.Scene {
  private readonly level: LevelData;
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private levelHeightPx = 0;

  constructor(level: LevelData) {
    super("play");
    this.level = level;
  }

  create(): void {
    const tileSize = this.level.tileSize;
    const widthPx = this.level.rows[0].length * tileSize;
    this.levelHeightPx = this.level.rows.length * tileSize;

    this.makeTexture("tile", tileSize, tileSize, 0x4a7ab5);
    this.makeTexture("hazard", tileSize, tileSize, 0xe05252);
    this.makeTexture("player", Math.round(tileSize * 0.75), tileSize, 0xf2c14e);

    const solids = this.physics.add.staticGroup();
    const hazards = this.physics.add.staticGroup();

    this.level.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        const tileX = x * tileSize + tileSize / 2;
        const tileY = y * tileSize + tileSize / 2;

        if (row.charAt(x) === "#") {
          solids.create(tileX, tileY, "tile");
        } else if (row.charAt(x) === "^") {
          hazards.create(tileX, tileY, "hazard");
        }
      }
    });

    this.player = this.physics.add.sprite(
      this.level.spawn.x * tileSize + tileSize / 2,
      this.level.spawn.y * tileSize,
      "player",
    );

    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, solids);

    this.physics.add.overlap(this.player, hazards, () => {
      this.respawn();
    });

    this.physics.world.setBounds(0, 0, widthPx, this.levelHeightPx);
    this.cameras.main.setBounds(0, 0, widthPx, this.levelHeightPx);
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

    this.cursors = this.input.keyboard!.createCursorKeys();
  }

  update(): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;

    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-MOVE_SPEED);
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(MOVE_SPEED);
    } else {
      this.player.setVelocityX(0);
    }

    const wantsJump = this.cursors.up.isDown || this.cursors.space.isDown;
    if (wantsJump && body.blocked.down) {
      this.player.setVelocityY(JUMP_VELOCITY);
    }

    if (this.player.y > this.levelHeightPx) {
      this.respawn();
    }
  }

  private respawn(): void {
    const tileSize = this.level.tileSize;

    this.player.setVelocity(0, 0);
    this.player.setPosition(
      this.level.spawn.x * tileSize + tileSize / 2,
      this.level.spawn.y * tileSize,
    );
  }

  private makeTexture(
    key: string,
    width: number,
    height: number,
    color: number,
  ): void {
    const graphics = this.add.graphics();
    graphics.fillStyle(color, 1);
    graphics.fillRect(0, 0, width, height);
    graphics.generateTexture(key, width, height);
    graphics.destroy();
  }
}
