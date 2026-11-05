
import Phaser from "phaser";
import { PlayScene } from "./PlayScene";
import { EditorScene } from "./EditorScene";
import { mountEditorToolbar } from "./editorToolbar";
import {
  FALLBACK_LEVEL,
  type LevelData,
  type LevelDocument,
} from "./level";
import initializeAuthentication from "./authentication";

const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ??
  "http://localhost:8080";

type Mode = "play" | "editor";

interface LoadResult {
  level: LevelData;
  source: string;
}

function currentMode(): Mode {
  return window.location.hash === "#editor" ? "editor" : "play";
}

async function fetchSampleLevel(): Promise<LoadResult> {
  try {
    const response = await fetch(
      `${API_BASE}/api/levels/sample-hazards`,
    );

    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}`);
    }

    const document_ = (await response.json()) as LevelDocument;

    return {
      level: JSON.parse(document_.data) as LevelData,
      source: `backend API (${document_.name})`,
    };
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
  };

  const response = await fetch(`${API_BASE}/api/levels`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(document_),
  });

  if (!response.ok) {
    throw new Error(`Could not save level (${response.status})`);
  }

  return slug;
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
    level = JSON.parse(document_.data) as LevelData;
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

  scene.loadLevel(level);
}

async function bootPlay(): Promise<void> {
  setText(
    "instructions",
    "Arrow keys to move, up arrow or space to jump, R to restart. Blue flags are checkpoints; reach the checkered flag to finish. The level is fetched from the Spring Boot API at startup.",
  );

  const { level, source } = await fetchSampleLevel();

  setText("status", `Level loaded from: ${source}`);
  createGame(new PlayScene(level));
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
      mountEditorToolbar(toolbar, scene, {
        listLevels: listSavedLevels,
        saveLevel: (name) => saveLevelToBackend(scene, name),
        loadLevel: (slug) => loadSavedLevel(scene, slug),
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
  } else {
    void bootPlay();
  }
}

boot();
initializeAuthentication(API_BASE);
