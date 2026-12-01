import ApiClient from "./ApiClient";
import type { LevelData, LevelDocument } from "./level";
import {assetUrl, normalizeAssets} from "./customAssets";
import { createSlug, ownedBySomeoneElse } from "./levelLists";
import { loadSession, saveSession, type Session } from "./sharing";

/** Every call the frontend makes to the Spring Boot API. */

export const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? "http://localhost:8080";

export const SAMPLE_LEVEL_SLUG = "sample-hazards";

/** Authorization header for the saved login, if there is one. */
export function authHeaders(): Record<string, string> {
  const session = loadSession();
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}

/** The server's error message (for example "Place a goal before publishing."), or a fallback. */
export async function errorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string" && body.message.trim()) {
      return body.message;
    }
  } catch {
    // Not JSON; use the fallback.
  }
  return fallback;
}

/** Parses a level's JSON, checks its shape and drops custom art entries that aren't valid. */
export function parseLevelData(data: string): LevelData {
  let level: LevelData;
  try {
    level = JSON.parse(data) as LevelData;
  } catch {
    throw new Error("The saved level contains invalid JSON data.");
  }

  if (
    !level ||
    typeof level !== "object" ||
    typeof level.tileSize !== "number" ||
    !Array.isArray(level.rows) ||
    !level.spawn ||
    typeof level.spawn.x !== "number" ||
    typeof level.spawn.y !== "number"
  ) {
    throw new Error("The saved level has an invalid format.");
  }

  const assets = normalizeAssets(level.assets);
  if (assets) level.assets = assets;
  else delete level.assets;
  return level;
}

/** Sends the login too, because only its author can open a level that isn't published. */
export async function getLevel(slug: string): Promise<LevelDocument> {
  const response = await fetch(`${API_BASE}/api/levels/${encodeURIComponent(slug)}`, {
    headers: authHeaders(),
  });
  if (response.status === 404) {
    throw new Error("That level does not exist or is no longer published.");
  }
  if (!response.ok) {
    throw new Error(`Could not load the level (${response.status}).`);
  }
  return (await response.json()) as LevelDocument;
}

/**
 * Levels the current user can see: every published level and sample level,
 * plus the user's own drafts. Sends the login so the server knows whose drafts to include.
 */
export async function listLevels(): Promise<LevelDocument[]> {
  const response = await fetch(`${API_BASE}/api/levels`, { headers: authHeaders() });
  if (!response.ok) {
    throw new Error(`Could not load levels (${response.status}).`);
  }
  return (await response.json()) as LevelDocument[];
}

export async function listPublishedLevels(): Promise<LevelDocument[]> {
  const response = await fetch(`${API_BASE}/api/levels?published=true`);
  if (!response.ok) {
    throw new Error(`Could not load published levels (${response.status}).`);
  }
  return (await response.json()) as LevelDocument[];
}

/** Level name search on the server (first 20 matches). */
export async function searchLevels(query: string): Promise<LevelDocument[]> {
  const response = await fetch(`${API_BASE}/api/levels?query=${encodeURIComponent(query)}`);
  if (!response.ok) {
    throw new Error(`Search failed (${response.status}).`);
  }
  return (await response.json()) as LevelDocument[];
}

/**
 * Saves a level under a name and returns its slug. `confirmOverwrite` is asked
 * when a level with the same name already exists.
 */
export async function saveLevel(
  level: LevelData,
  name: string,
  confirmOverwrite: (name: string) => boolean,
): Promise<string> {
  const slug = createSlug(name);
  if (!slug) {
    throw new Error("This name cannot be used. Try using letters or numbers.");
  }

  const existing = (await listLevels()).find((saved) => saved.slug === slug);
  if (existing) {
    if (ownedBySomeoneElse(existing, loadSession()?.username ?? null)) {
      throw new Error(`Another creator already has a level called "${existing.name}". Pick a different name.`);
    }
    if (!confirmOverwrite(name)) {
      throw new Error("Save cancelled.");
    }
  }

  const document_: LevelDocument = {
    slug,
    name: name.trim(),
    data: JSON.stringify(level),
    ratings: "[]",
  };

  const response = await fetch(`${API_BASE}/api/levels`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(document_),
  });

  if (!response.ok) {
    throw new Error(await errorMessage(response, `Could not save level (${response.status}).`));
  }
  return slug;
}

export async function publishLevel(slug: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/levels/${encodeURIComponent(slug)}/publish`, {
    method: "POST",
    headers: authHeaders(),
  });

  if (!response.ok) {
    const fallback =
      response.status === 401 || response.status === 403
        ? "You can only publish your own levels. Try logging in again."
        : `Could not publish level (${response.status}).`;
    throw new Error(await errorMessage(response, fallback));
  }
}

/** Counts one play. Failures are ignored; a missed count never stops anyone playing. */
export async function recordPlay(slug: string): Promise<{ plays: number } | null> {
  try {
    const response = await fetch(`${API_BASE}/api/levels/${encodeURIComponent(slug)}/play`, { method: "POST" });
    if (!response.ok) return null;
    return (await response.json()) as { plays: number };
  } catch {
    return null;
  }
}

/** Records a successful run; a failed stats request never interrupts gameplay. */
export async function recordClear(
  slug: string,
  timeMs: number,
): Promise<Pick<LevelDocument, "plays" | "clears" | "bestTimeMs"> | null> {
  try {
    const response = await fetch(`${API_BASE}/api/levels/${encodeURIComponent(slug)}/clear`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ timeMs }),
    });
    if (!response.ok) return null;
    const level = (await response.json()) as LevelDocument;
    return { plays: level.plays, clears: level.clears, bestTimeMs: level.bestTimeMs };
  } catch {
    return null;
  }
}

/** Permanently deletes one of the signed-in creator's own levels. */
export async function deleteLevel(slug: string): Promise<void> {
  const response = await fetch(`${API_BASE}/api/levels/${encodeURIComponent(slug)}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (!response.ok) {
    const fallback = response.status === 401 || response.status === 403
      ? "You can only delete your own levels. Log in again and try."
      : `Could not delete level (${response.status}).`;
    throw new Error(await errorMessage(response, fallback));
  }
}

/** Uploads a custom art image and returns its URI. */
export async function uploadAsset(file: File): Promise<string> {
  if (!loadSession()) {
    throw new Error("Log in to upload custom art.");
  }

  const form = new FormData();
  form.append("file", file);

  const response = await fetch(`${API_BASE}/api/assets`, {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });

  if (!response.ok) {
    const fallback =
      response.status === 401 || response.status === 403
        ? "Your login may have expired. Log in again to upload."
        : `Could not upload image (${response.status}).`;
    throw new Error(await errorMessage(response, fallback));
  }

  return ((await response.json()) as { uri: string }).uri;
}

export async function getBitmap(uri: string): Promise<ImageBitmap> {
  const response = await fetch(assetUrl(API_BASE, uri));
  if (!response.ok) {
    throw new Error(`Asset request failed (${response.status})`);
  }
  return await createImageBitmap(await response.blob());
}

/** Logs in, remembers the session and returns it. */
export async function logIn(username: string, password: string): Promise<Session> {
  const client = new ApiClient(API_BASE);
  let ok: boolean;
  try {
    ok = await client.login(username, password);
  } catch {
    throw new Error("Could not reach the server. Check that the backend is running.");
  }
  if (!ok) {
    throw new Error("That username and password don't match an account.");
  }
  const session = { username, token: client.token };
  saveSession(session);
  return session;
}

export async function register(username: string, password: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new Error("Could not reach the server. Check that the backend is running.");
  }
  if (response.status === 409) {
    throw new Error("That username is taken. Try another one.");
  }
  if (!response.ok) {
    // A 400 explains which sign-up rule was broken.
    throw new Error(await errorMessage(response, `Could not create the account (${response.status}).`));
  }
}


export interface LevelReport {
  id: number;
  levelSlug: string;
  levelName: string;
  reporter: string;
  reason: string;
  status: "OPEN" | "UNDER_REVIEW" | "RESOLVED" | "REJECTED";
  createdAt: string;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  moderatorNote?: string | null;
}

export async function submitLevelReport(
  levelSlug: string,
  reason: string
): Promise<void> {
  const response = await fetch(`${API_BASE}/api/reports`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({ levelSlug, reason }),
  });

  if (!response.ok) {
    throw new Error(
      await errorMessage(
        response,
        response.status === 401
          ? "Log in to report a level."
          : `Could not submit report (${response.status}).`
      )
    );
  }
}

export async function listLevelReports(): Promise<LevelReport[]> {
  const response = await fetch(`${API_BASE}/api/reports`, {
    headers: authHeaders(),
  });

  if (!response.ok) {
    throw new Error(
      await errorMessage(
        response,
        `Could not load reports (${response.status}).`
      )
    );
  }

  return (await response.json()) as LevelReport[];
}

export async function reviewLevelReport(
  id: number,
  status: "UNDER_REVIEW" | "RESOLVED" | "REJECTED",
  moderatorNote: string,
  unpublishLevel: boolean
): Promise<LevelReport> {
  const response = await fetch(`${API_BASE}/api/reports/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify({
      status,
      moderatorNote,
      unpublishLevel,
    }),
  });

  if (!response.ok) {
    throw new Error(
      await errorMessage(
        response,
        `Could not update report (${response.status}).`
      )
    );
  }

  return (await response.json()) as LevelReport;
}

export interface LeaderboardEntry {
  username: string;
  timeMs: number;
}

export async function getLeaderboard(slug: string): Promise<LeaderboardEntry[]> {
  const response = await fetch(`${API_BASE}/api/levels/${encodeURIComponent(slug)}/leaderboard`);
  if (!response.ok) throw new Error("Could not load leaderboard.");
  return await response.json() as LeaderboardEntry[];
}
