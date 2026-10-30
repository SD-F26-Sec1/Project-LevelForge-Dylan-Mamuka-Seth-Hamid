import Phaser from "phaser";
import { PlayScene } from "./PlayScene";
import { EditorScene } from "./EditorScene";
import { mountEditorToolbar } from "./editorToolbar";
import { FALLBACK_LEVEL, type LevelData, type LevelDocument } from "./level";

// API_BASE is set at build time via the VITE_API_BASE environment variable.
// On Render, the Blueprint injects this from the backend service URL.
// Locally it falls back to the Spring Boot dev server on port 8080.
const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? "http://localhost:8080";

type Mode = "play" | "editor";

interface LoadResult {
  level: LevelData;
  source: string;
}

/** "#editor" opens the level editor; anything else opens the game. */
function currentMode(): Mode {
  return window.location.hash === "#editor" ? "editor" : "play";
}

/**
 * Fetches the sample level from the Spring Boot API. This request is the point
 * of the proof of concept: it shows the game client, the HTTP layer and the
 * database working together.
 */
async function loadLevel(): Promise<LoadResult> {
  try {
    const response = await fetch(`${API_BASE}/api/levels/sample-hazards`);
    if (!response.ok) {
      throw new Error(`Backend responded with ${response.status}`);
    }
    const document_ = (await response.json()) as LevelDocument;
    return {
      level: JSON.parse(document_.data) as LevelData,
      source: `backend API (${document_.name})`,
    };
  } catch (error) {
    console.warn("Backend unreachable, falling back to the bundled level.", error);
    return { level: FALLBACK_LEVEL, source: "bundled fallback (backend unreachable)" };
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
      arcade: { gravity: { x: 0, y: 900 }, debug: false },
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

async function bootPlay(): Promise<void> {
  setText(
    "instructions",
    "Arrow keys to move, up arrow or space to jump, R to restart. Blue flags are checkpoints; reach the checkered flag to finish. The level is fetched from the Spring Boot API at startup.",
  );
  const { level, source } = await loadLevel();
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
    if (toolbar) mountEditorToolbar(toolbar, scene);
  });
}

function boot(): void {
  const mode = currentMode();
  markActiveNav(mode);
  // Each mode builds its own Phaser game, so switching modes reloads the page.
  window.addEventListener("hashchange", () => window.location.reload());

  if (mode === "editor") {
    bootEditor();
  } else {
    void bootPlay();
  }
}

boot();
