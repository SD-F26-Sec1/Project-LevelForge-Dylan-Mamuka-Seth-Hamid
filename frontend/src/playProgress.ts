/**
 * Tracks a single run through a level: where the player respawns, which
 * checkpoints are active, how many times they died, and whether they finished.
 * No Phaser dependency, so the rules can be unit tested.
 *
 * Rules:
 * - The player starts at the spawn point.
 * - Touching a checkpoint makes it the respawn point (the most recently
 *   touched checkpoint wins, like most platformers).
 * - Every respawn counts as a death.
 * - Touching the goal finishes the level once; after that nothing changes.
 */
export class PlayProgress {
  private respawn: { x: number; y: number };
  private activeCheckpoint: string | null = null;
  private readonly touched = new Set<string>();
  private deathCount = 0;
  private finished = false;
  private finishTimeMs: number | null = null;
  private startTimeMs: number | null;

  /**
   * Leave out `startTimeMs` to start the clock the first time the run reads
   * the time (its first frame). Phaser's scene clock still reads 0 while a new
   * game is booting, so starting it in create() counted the time since the page
   * loaded.
   */
  constructor(spawn: { x: number; y: number }, startTimeMs?: number) {
    this.respawn = { ...spawn };
    this.startTimeMs = startTimeMs ?? null;
  }

  get respawnPoint(): { x: number; y: number } {
    return { ...this.respawn };
  }

  get deaths(): number {
    return this.deathCount;
  }

  get completed(): boolean {
    return this.finished;
  }

  /** True if this checkpoint is the current respawn point. */
  isActive(x: number, y: number): boolean {
    return this.activeCheckpoint === key(x, y);
  }

  /** True if the player has ever touched this checkpoint. */
  hasTouched(x: number, y: number): boolean {
    return this.touched.has(key(x, y));
  }

  /** Returns true if this touch changed the respawn point. */
  touchCheckpoint(x: number, y: number): boolean {
    if (this.finished || this.isActive(x, y)) {
      return false;
    }
    this.activeCheckpoint = key(x, y);
    this.touched.add(key(x, y));
    this.respawn = { x, y };
    return true;
  }

  /** Records a death and returns where the player should reappear. */
  die(): { x: number; y: number } {
    if (!this.finished) {
      this.deathCount += 1;
    }
    return this.respawnPoint;
  }

  /** Returns true only the first time the goal is reached. */
  reachGoal(nowMs: number): boolean {
    if (this.finished) {
      return false;
    }
    this.startClock(nowMs);
    this.finished = true;
    this.finishTimeMs = nowMs;
    return true;
  }

  /** Seconds from the start of the run to now, or to the finish once completed. */
  elapsedSeconds(nowMs: number): number {
    const start = this.startClock(nowMs);
    const end = this.finishTimeMs ?? nowMs;
    return Math.max(0, (end - start) / 1000);
  }

  private startClock(nowMs: number): number {
    this.startTimeMs ??= nowMs;
    return this.startTimeMs;
  }
}

function key(x: number, y: number): string {
  return `${x},${y}`;
}
