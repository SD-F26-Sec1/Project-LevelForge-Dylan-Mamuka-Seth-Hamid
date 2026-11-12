import type { LevelData } from "./level";

/**
 * Event emitted on the Phaser game's event emitter when the creator reaches
 * the goal during an editor playtest. The payload is the LevelData that was
 * beaten.
 */
export const PLAYTEST_BEATEN = "levelforge:playtest-beaten";

/**
 * Beat-before-publish rule: a level can only be published after its creator
 * has finished it at least once in a playtest.
 *
 * The beaten level is remembered by content, so any later edit (even a single
 * tile) locks publishing again until the changed level is beaten. This stops
 * someone from beating an easy level and then publishing an impossible one.
 * No Phaser dependency, so the rule can be unit tested.
 */
export class PublishGate {
  private beatenFingerprint: string | null = null;

  /** Call when the creator completes a playtest of `level`. */
  markBeaten(level: LevelData): void {
    this.beatenFingerprint = fingerprint(level);
  }

  /** True only if exactly this level has been beaten in a playtest. */
  canPublish(level: LevelData): boolean {
    return (
      this.beatenFingerprint !== null &&
      this.beatenFingerprint === fingerprint(level)
    );
  }

  /** Forget any beaten level, e.g. after loading a different level. */
  reset(): void {
    this.beatenFingerprint = null;
  }
}

/** A level can only be beaten if it has a goal to reach. */
export function hasGoal(level: LevelData): boolean {
  return (level.entities ?? []).some((entity) => entity.type === "goal");
}

function fingerprint(level: LevelData): string {
  const entities = [...(level.entities ?? [])]
    .map((e) => `${e.type}:${e.x},${e.y}`)
    .sort();
  return JSON.stringify({
    formatVersion: level.formatVersion,
    tileSize: level.tileSize,
    spawn: level.spawn,
    rows: level.rows,
    entities,
  });
}
