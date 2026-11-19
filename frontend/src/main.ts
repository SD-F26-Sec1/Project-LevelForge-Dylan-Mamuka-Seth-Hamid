
import Phaser from "phaser";
import { PlayScene } from "./PlayScene";
import { EditorScene } from "./EditorScene";
import { mountEditorToolbar } from "./editorToolbar";
import {
  FALLBACK_LEVEL,
  type AssetSlot,
  type LevelData,
  type LevelDocument,
} from "./level";
import { loadLevelArt, type LoadedArt } from "./assetLoader";
import { assetUrl, normalizeAssets } from "./customAssets";
import initializeAuthentication from "./authentication";
import { loadSession, shareUrl, slugFromHash } from "./sharing";
import initializeSearchForm from "./searchLevel";
import initializeGallery from "./gallery";

const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  "http://localhost:8080";

type Mode = "play" | "editor" | "gallery";

interface LoadResult {
  level: LevelData;
  source: string;
}

function currentMode(): Mode {
  if (window.location.hash === "#editor") return "editor";
  if (window.location.hash === "#gallery") return "gallery";
  return "play";
}

const DEFAULT_LEVEL_SLUG = "sample-hazards";

/** Authorization header for the saved login, if there is one. */
function authHeaders(): Record<string, string> {
  const session = loadSession();
  return session ? { Authorization: `Bearer ${session.token}` } : {};
}

/** The server's error message (for example "Place a goal before publishing."), or a fallback. */
async function errorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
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

function describeLevel(document_: LevelDocument): string {
  return document_.author
    ? `"${document_.name}" by ${document_.author}`
    : `"${document_.name}"`;
}

/** Parses a level's JSON and drops any custom art entries that aren't valid. */
function parseLevelData(data: string): LevelData {
  const level = JSON.parse(data) as LevelData;
  if (level && typeof level === "object") {
    const assets = normalizeAssets(level.assets);
    if (assets) level.assets = assets;
    else delete level.assets;
  }
  return level;
}

/** Downloads a level's custom art (if it has any). Missing images fall back to the built-in art. */
async function loadArt(level: LevelData): Promise<{ art: LoadedArt; note: string }> {
  const { art, failed } = await loadLevelArt(level.assets, API_BASE, level.tileSize);
  return {
    art,
    note: failed.length > 0 ? " (some custom art could not be loaded)" : "",
  };
}

async function fetchLevel(slug: string): Promise<LoadResult> {
  const response = await fetch(
    `${API_BASE}/api/levels/${encodeURIComponent(slug)}`,
  );

  if (response.status === 404) {
    throw new Error("That level does not exist (it may have been deleted).");
  }

  if (!response.ok) {
    throw new Error(`Backend responded with ${response.status}`);
  }

  const document_ = (await response.json()) as LevelDocument;

  return {
    level: parseLevelData(document_.data),
    source: describeLevel(document_),
  };
}

async function fetchSampleLevel(): Promise<LoadResult> {
  try {
    const result = await fetchLevel(DEFAULT_LEVEL_SLUG);
    return { ...result, source: `backend API (${result.source})` };
  } catch (error) {
    console.warn(
      "Backend unreachable, falling back to the bundled level.",
      error,
    );

    return {
      level: FALLBACK_LEVEL,
      source: "bundled fallback (backend unreachable)",
    };
  }
}

function createGame(scene: Phaser.Scene): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    width: 640,
    height: 360,
    backgroundColor: "#1d2230",
    pixelArt: true,
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 900 },
        debug: false,
      },
    },
    scene,
  });
}

function setText(id: string, text: string): void {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function markActiveNav(mode: Mode): void {
  document.querySelectorAll<HTMLAnchorElement>("nav a").forEach((link) => {
    link.classList.toggle("active", link.dataset.mode === mode);
  });
}

function createSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
}

async function listSavedLevels(): Promise<LevelDocument[]> {
  const response = await fetch(`${API_BASE}/api/levels`);

  if (!response.ok) {
    throw new Error(`Could not retrieve levels (${response.status})`);
  }

  return (await response.json()) as LevelDocument[];
}

async function saveLevelToBackend(
  scene: EditorScene,
  name: string,
): Promise<string> {
  const slug = createSlug(name);

  if (!slug) {
    throw new Error(
      "This name cannot be used. Try using letters or numbers.",
    );
  }

  const existingLevels = await listSavedLevels();
  const alreadyExists = existingLevels.some(
    (level) => level.slug === slug,
  );

  if (
    alreadyExists &&
    !window.confirm(
      `A level named "${name}" already exists. Do you want to overwrite it?`,
    )
  ) {
    throw new Error("Save cancelled.");
  }

  const document_: LevelDocument = {
    slug,
    name: name.trim(),
    data: JSON.stringify(scene.getLevel()),
    ratings: "[]"
  };

  const response = await fetch(`${API_BASE}/api/levels`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
    },
    body: JSON.stringify(document_),
  });

  if (!response.ok) {
    throw new Error(
      await errorMessage(response, `Could not save level (${response.status})`),
    );
  }

  return slug;
}

/**
 * Saves the level, publishes it and returns the link to share. The level must
 * have a goal and the user must be logged in; the server checks both too.
 */
async function publishLevelToBackend(
  scene: EditorScene,
  name: string,
): Promise<string> {
  if (!loadSession()) {
    throw new Error("Log in (below the game) to publish levels.");
  }

  if (!scene.getStats().hasGoal) {
    throw new Error("Place a goal before publishing.");
  }

  const slug = await saveLevelToBackend(scene, name);

  const response = await fetch(
    `${API_BASE}/api/levels/${encodeURIComponent(slug)}/publish`,
    { method: "POST", headers: authHeaders() },
  );

  if (!response.ok) {
    const fallback =
      response.status === 401 || response.status === 403
        ? "You can only publish your own levels. Try logging in again."
        : `Could not publish level (${response.status})`;
    throw new Error(await errorMessage(response, fallback));
  }

  return shareUrl(window.location.href, slug);
}

async function loadSavedLevel(
  scene: EditorScene,
  slug: string,
): Promise<void> {
  const response = await fetch(
    `${API_BASE}/api/levels/${encodeURIComponent(slug)}`,
  );

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "That saved level could not be found."
        : `Could not load level (${response.status})`,
    );
  }

  const document_ = (await response.json()) as LevelDocument;

  let level: LevelData;

  try {
    level = parseLevelData(document_.data);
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

  const { art } = await loadArt(level);
  scene.loadLevel(level, art);
}

/** Uploads an image to the backend and uses it for one part of the level in the editor. */
async function uploadArtToBackend(
  scene: EditorScene,
  slot: AssetSlot,
  file: File,
): Promise<void> {
  if (!loadSession()) {
    throw new Error("Log in (below the game) to upload custom art.");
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
        : `Could not upload image (${response.status})`;
    throw new Error(await errorMessage(response, fallback));
  }

  const { uri } = (await response.json()) as { uri: string };
  const { art } = await loadLevelArt({ [slot]: uri }, API_BASE, scene.getLevel().tileSize);
  const canvas = art[slot];

  if (!canvas) {
    throw new Error("The image uploaded but could not be shown. Try a different file.");
  }

  scene.setCustomArt(slot, uri, canvas);
}

async function bootPlay(): Promise<void> {
  setText(
    "instructions",
    "Arrow keys to move, up arrow or space to jump, R to restart. Blue flags are checkpoints; reach the checkered flag to finish. The level is fetched from the Spring Boot API at startup.",
  );

  const sharedSlug = slugFromHash(window.location.hash);

  if (sharedSlug) {
    try {
      const { level, source } = await fetchLevel(sharedSlug);
      const { art, note } = await loadArt(level);
      setText("status", `Playing ${source}${note}`);
      createGame(new PlayScene(level, art));
      // The shared level is running; do not start the sample level as well.
      return;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      setText("status", `Could not load the shared level: ${reason}`);
      console.warn("Shared level failed to load.", error);
    }
  }

  const { level, source } = await fetchSampleLevel();
  const { art, note } = await loadArt(level);

  if (!sharedSlug) {
    setText("status", `Level loaded from: ${source}${note}`);
  }
  createGame(new PlayScene(level, art));
}

function bootEditor(): void {
  setText(
    "instructions",
    "Click or drag to paint, right-click to erase. Keys 1 to 6 switch tools and Ctrl/Cmd+Z undoes. Scroll with the mouse wheel, arrow keys, middle-click drag or the bar under the level. Painting near the right edge makes the level longer.",
  );

  setText("status", "Level editor: new blank level");

  const scene = new EditorScene();
  const game = createGame(scene);

  game.events.once(Phaser.Core.Events.READY, () => {
    const toolbar = document.getElementById("editor-toolbar");

    if (toolbar) {
      const toolbarControls = mountEditorToolbar(toolbar, scene, {
        listLevels: listSavedLevels,
        saveLevel: (name) => saveLevelToBackend(scene, name),
        loadLevel: (slug) => loadSavedLevel(scene, slug),
        publishLevel: (name) => publishLevelToBackend(scene, name),
        uploadArt: (slot, file) => uploadArtToBackend(scene, slot, file),
        assetUrl: (uri) => assetUrl(API_BASE, uri),
        playtestLevel: () => {
          const level = scene.getLevel();
          const artSnapshot = scene.getArt();

          // Build a <dialog> overlay to host the playtest Phaser game.
          const overlay = document.createElement("dialog");
          overlay.id = "playtest-overlay";
          overlay.setAttribute("aria-label", "Playtest");

          const closeBtn = document.createElement("button");
          closeBtn.type = "button";
          closeBtn.textContent = "✕ Close playtest";
          closeBtn.id = "playtest-close";

          const gameHost = document.createElement("div");
          gameHost.id = "playtest-game";

          overlay.append(closeBtn, gameHost);
          document.body.append(overlay);
          overlay.showModal();

          const playtestScene = new PlayScene(level, artSnapshot, () => {
            toolbarControls.markPlaytestBeaten();
          });

          const playtestGame = new Phaser.Game({
            type: Phaser.AUTO,
            parent: "playtest-game",
            width: 640,
            height: 360,
            backgroundColor: "#1d2230",
            pixelArt: true,
            physics: {
              default: "arcade",
              arcade: { gravity: { x: 0, y: 900 }, debug: false },
            },
            scene: playtestScene,
          });

          const closePlaytest = () => {
            playtestGame.destroy(true);
            overlay.remove();
          };

          closeBtn.addEventListener("click", closePlaytest);
          overlay.addEventListener("cancel", closePlaytest); // Esc key
        },
      });
    }
  });
}

function boot(): void {
  const mode = currentMode();

  markActiveNav(mode);

  window.addEventListener("hashchange", () => {
    window.location.reload();
  });

  if (mode === "editor") {
    bootEditor();
  } else if (mode === "gallery") {
    initializeGallery(API_BASE);
  } else {
    void bootPlay();
  }
}

boot();
initializeAuthentication(API_BASE);
initializeSearchForm(API_BASE, (_levelDocument) => {
  // TODO: implement proper level loading
  console.log("Loading level...")
}).then(_ => {});
