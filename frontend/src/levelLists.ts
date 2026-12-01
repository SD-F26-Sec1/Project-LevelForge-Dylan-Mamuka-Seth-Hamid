import type { LevelDocument } from "./level";

/**
 * Sorting and filtering for the level lists on Home and Browse. Kept free of
 * DOM code so it can be unit tested.
 */

function publishedTime(level: LevelDocument): number {
  const time = level.publishedAt ? Date.parse(level.publishedAt) : Number.NaN;
  return Number.isNaN(time) ? 0 : time;
}

/** Published levels only, most played first. Ties go to the newer level. */
export function byPopularity(levels: LevelDocument[]): LevelDocument[] {
  return levels
    .filter((level) => level.published)
    .sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0) || publishedTime(b) - publishedTime(a));
}

/** Published levels only, newest first. */
export function newestFirst(levels: LevelDocument[]): LevelDocument[] {
  return levels.filter((level) => level.published).sort((a, b) => publishedTime(b) - publishedTime(a));
}

/** Levels saved by one user, drafts and published, in name order. */
export function levelsBy(levels: LevelDocument[], username: string): LevelDocument[] {
  return levels
    .filter((level) => level.author === username)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

/**
 * The levels the editor's Load list offers: your own levels when logged in,
 * or levels saved without an account when you're a guest. Other creators'
 * levels are left out, since the server won't let you save over them.
 */
export function editableLevels(levels: LevelDocument[], username: string | null): LevelDocument[] {
  if (username) return levelsBy(levels, username);
  return levels
    .filter((level) => !level.author)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

/** True when `level` belongs to another creator, so saving under its name would be refused. */
export function ownedBySomeoneElse(level: LevelDocument, username: string | null): boolean {
  return Boolean(level.author) && level.author !== username;
}

export function creatorStats(
  levels: LevelDocument[],
  username: string,
): { saved: number; published: number; plays: number } {
  const mine = levelsBy(levels, username);
  return {
    saved: mine.length,
    published: mine.filter((level) => level.published).length,
    plays: mine.reduce((sum, level) => sum + (level.plays ?? 0), 0),
  };
}

export function matchesSearch(level: LevelDocument, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = `${level.name} ${level.author ?? ""}`.toLowerCase();
  return words.every((word) => haystack.includes(word));
}

export function playsLabel(plays: number | undefined): string {
  const count = plays ?? 0;
  return `${count.toLocaleString("en-US")} ${count === 1 ? "play" : "plays"}`;
}

/** "12 plays · 3 clears · Best 9.7s", shown on level cards and the play page. */
export function levelStatsLabel(
  stats: Partial<Pick<LevelDocument, "plays" | "clears" | "bestTimeMs">>,
): string {
  const clears = stats.clears ?? 0;
  const best = stats.bestTimeMs != null ? ` · Best ${(stats.bestTimeMs / 1000).toFixed(1)}s` : "";
  return `${playsLabel(stats.plays)} · ${clears.toLocaleString("en-US")} ${clears === 1 ? "clear" : "clears"}${best}`;
}

/** "my castle!" -> "my-castle". Matches the slugs the editor has always used. */
export function createSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
}
