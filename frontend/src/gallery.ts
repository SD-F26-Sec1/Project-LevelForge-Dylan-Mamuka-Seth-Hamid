import type { LevelDocument } from "./level";

/**
 * Loads the public levels from the backend and renders them as playable cards.
 * Search and ratings are intentionally left to the separate Sprint 2 task.
 */
export default async function initializeGallery(apiBase: string): Promise<void> {
  const gallery = document.getElementById("public-gallery");
  const status = document.getElementById("gallery-status");
  const list = document.getElementById("gallery-list");

  if (!gallery || !status || !list) return;

  gallery.hidden = false;

  // The gallery is its own page view; hide the game and account forms.
  const game = document.getElementById("game");
  if (game) game.hidden = true;

  const globalStatus = document.getElementById("status");
  if (globalStatus) globalStatus.hidden = true;

  for (const id of ["editor-toolbar", "editor-scroll", "register-form", "login-form"]) {
    const element = document.getElementById(id);
    if (element) element.hidden = true;
  }

  const instructions = document.getElementById("instructions");
  if (instructions) {
    instructions.textContent = "Choose a published level below to start playing.";
  }

  status.textContent = "Loading published levels...";
  list.replaceChildren();

  try {
    const response = await fetch(`${apiBase}/api/levels?published=true`);

    if (!response.ok) {
      throw new Error(`Could not load the public gallery (${response.status}).`);
    }

    const levels = (await response.json()) as LevelDocument[];
    list.replaceChildren();

    if (levels.length === 0) {
      status.textContent = "No published levels yet. Be the first to publish one from the Level Editor!";
      return;
    }

    for (const level of levels) {
      const card = document.createElement("article");
      card.className = "gallery-card";

      const title = document.createElement("h3");
      title.textContent = level.name || "Untitled level";

      const author = document.createElement("p");
      author.textContent = level.author
        ? `Created by ${level.author}`
        : "Community level";

      const date = document.createElement("p");
      if (level.publishedAt) {
        const publishedDate = new Date(level.publishedAt);
        date.textContent = Number.isNaN(publishedDate.getTime())
          ? ""
          : `Published ${publishedDate.toLocaleDateString()}`;
      }

      const play = document.createElement("a");
      play.className = "gallery-play-link";
      play.href = `#play/${encodeURIComponent(level.slug)}`;
      play.textContent = "Play level";

      card.append(title, author);
      if (date.textContent) card.append(date);
      card.append(play);
      list.append(card);
    }

    status.textContent = `${levels.length} published level${levels.length === 1 ? "" : "s"}`;
  } catch (error) {
    status.textContent =
      error instanceof Error ? error.message : "Could not load published levels.";
  }
}
