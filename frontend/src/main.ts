
import Phaser from "phaser";
import { PlayScene } from "./PlayScene";
import { FALLBACK_LEVEL, type LevelData, type LevelDocument } from "./level";

// API_BASE is set at build time via the VITE_API_BASE environment variable.
// On Render, the Blueprint injects this from the backend service URL.
// Locally it falls back to the Spring Boot dev server on port 8080.
const API_BASE: string =
  (import.meta.env.VITE_API_BASE as string | undefined) ?? "http://localhost:8080";

interface LoadResult {
  level: LevelData;
  source: string;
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

async function boot(): Promise<void> {
  const { level, source } = await loadLevel();

  const status = document.getElementById("status");
  if (status) {
    status.textContent = `Level loaded from: ${source}`;
  }

  new Phaser.Game({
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
    scene: new PlayScene(level),
  });
}

void boot();
