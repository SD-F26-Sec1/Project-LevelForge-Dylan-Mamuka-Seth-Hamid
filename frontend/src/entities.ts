import Phaser from "phaser";
import type { LevelEntity } from "./level";
import { TEX } from "./textures";

/** What an entity is allowed to ask the game to do when the player touches it. */
export interface PlayContext {
  /** Makes this checkpoint the respawn point. Returns true if it changed. */
  activateCheckpoint(checkpoint: Checkpoint): boolean;
  /** Ends the level as a win. */
  completeLevel(): void;
}

/**
 * Something placed on the level grid that reacts when the player touches it.
 * Hazards are tiles rather than entities, so they are handled by PlayScene.
 */
export abstract class Entity {
  constructor(
    readonly x: number,
    readonly y: number,
    readonly sprite: Phaser.Physics.Arcade.Image,
  ) {}

  abstract onTouch(context: PlayContext): void;
}

/** Touching it moves the player's respawn point here. */
export class Checkpoint extends Entity {
  onTouch(context: PlayContext): void {
    if (context.activateCheckpoint(this)) {
      this.sprite.setTexture(TEX.checkpointActive);
      // small "pop" so the player notices it activated
      this.sprite.scene.tweens.add({
        targets: this.sprite,
        scaleY: { from: 1.35, to: 1 },
        duration: 220,
        ease: "Back.Out",
      });
    }
  }

  deactivate(): void {
    this.sprite.setTexture(TEX.checkpoint);
  }
}

/** Touching it finishes the level. */
export class Goal extends Entity {
  onTouch(context: PlayContext): void {
    context.completeLevel();
  }
}

/** Builds the runtime object for one entity from the level data. */
export function createEntity(scene: Phaser.Scene, data: LevelEntity, tileSize: number): Entity {
  const sprite = scene.physics.add.staticImage(
    data.x * tileSize + tileSize / 2,
    data.y * tileSize + tileSize / 2,
    data.type === "goal" ? TEX.goal : TEX.checkpoint,
  );
  return data.type === "goal" ? new Goal(data.x, data.y, sprite) : new Checkpoint(data.x, data.y, sprite);
}
