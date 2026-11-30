import Phaser from "phaser";
import { PlayScene } from "../PlayScene";
import { SAMPLE_LEVEL_SLUG, getLevel, getLeaderboard, parseLevelData, recordClear, recordPlay } from "../api";
import { loadLevelArt } from "../assetLoader";
import { createGame } from "../game";
import { FALLBACK_LEVEL, type LevelData, type LevelDocument } from "../level";
import { playsLabel } from "../levelLists";
import { PLAYTEST_BEATEN } from "../publishGate";
import { editHash } from "../router";
import { shareUrl } from "../sharing";
import { el } from "../ui/dom";
import type { Cleanup, ViewContext } from "./types";

function formatBestTime(timeMs: number): string {
  return `${(timeMs / 1000).toFixed(1)}s`;
}

function legendItem(keys: string[], action: string): HTMLElement {
  const item = el("li");
  keys.forEach((key, index) => {
    if (index > 0) item.append(" or ");
    item.append(el("kbd", { text: key }));
  });
  item.append(` ${action}`);
  return item;
}

/** A level that ships with the frontend instead of coming from the backend, like the tutorial. */
export interface BuiltInLevel {
  level: LevelData;
  name: string;
  /** Short how-to-play steps shown under the game. */
  steps: string[];
}

/**
 * One level, big, with its name, creator and controls. #play with no slug
 * plays the sample level. Pass `builtIn` to play a level that ships with the
 * site (the tutorial), which needs no backend.
 */
export function playView(root: HTMLElement, ctx: ViewContext, slug: string | null, builtIn?: BuiltInLevel): Cleanup {
  let disposed = false;
  let game: Phaser.Game | null = null;

  const title = el("h1", { text: "Loading level..." });
  const byline = el("p", { class: "play-byline" });
  const actions = el("div", { class: "page-actions" });
  const frame = el("div", { class: "game-frame" });
  const status = el("p", { class: "play-status", role: "status" });

  const leaderboardBody = el("div", { role: "status" });
  const leaderboard = el("section", { class: "level-leaderboard", hidden: true },
    el("h2", { text: "🏆 Top 10 — Fastest Clears" }),
    el("p", { class: "leaderboard-note", text: "One personal best per player. Sign in to join the leaderboard." }),
    leaderboardBody,
  );
  leaderboard.id = "play-leaderboard";
  const leaderboardToggle = el("button", {
    type: "button", class: "button button-quiet leaderboard-toggle",
    text: "🏆 Leaderboard ▾", "aria-expanded": "false", "aria-controls": leaderboard.id,
  });
  leaderboardToggle.addEventListener("click", () => {
    leaderboard.hidden = !leaderboard.hidden;
    leaderboardToggle.setAttribute("aria-expanded", String(!leaderboard.hidden));
    leaderboardToggle.textContent = leaderboard.hidden ? "🏆 Leaderboard ▾" : "🏆 Leaderboard ▴";
  });
  let leaderboardRequest = 0;
  async function refreshLeaderboard(levelSlug: string): Promise<void> {
    const request = ++leaderboardRequest;
    try {
      const entries = await getLeaderboard(levelSlug);
      if (disposed || request !== leaderboardRequest) return;
      if (!entries.length) {
        leaderboardBody.textContent = "No ranked clears yet. Be the first!";
        return;
      }
      const table = el("table", { "aria-label": "Fastest players" },
        el("thead", {}, el("tr", {}, ...["Rank", "Player", "Best time"].map(text => el("th", { scope: "col", text })))),
        el("tbody", {}, ...entries.map((entry, index) => el("tr", {},
          el("td", { text: ["🥇 1", "🥈 2", "🥉 3"][index] ?? String(index + 1) }),
          el("td", { text: entry.username }),
          el("td", { text: `${(entry.timeMs / 1000).toFixed(3)}s` }),
        ))),
      );
      leaderboardBody.replaceChildren(table);
    } catch {
      if (!disposed && request === leaderboardRequest) leaderboardBody.textContent = "Leaderboard unavailable. Try reloading the page.";
    }
  }

  const legend = el(
    "div",
    { class: "controls-legend" },
    el(
      "ul",
      { "aria-label": "Keyboard controls" },
      legendItem(["←", "→"], "move"),
      legendItem(["↑", "Space"], "jump"),
      legendItem(["R"], "restart"),
    ),
    el(
      "ul",
      { "aria-label": "Controller controls" },
      legendItem(["Stick", "D-pad"], "move"),
      legendItem(["A"], "jump"),
      legendItem(["Start"], "restart"),
    ),
  );

  root.append(
    el(
      "div",
      { class: "page-wide" },
      el("header", { class: "page-head" }, el("div", {}, title, byline), actions),
      leaderboard,
      frame,
      status,
      builtIn &&
        el(
          "section",
          { class: "tutorial-steps", "aria-labelledby": "tutorial-steps-heading" },
          el("h2", { id: "tutorial-steps-heading", text: "How to play" }),
          el("ol", {}, ...builtIn.steps.map((step) => el("li", { text: step }))),
        ),
      legend,
    ),
  );

  async function load(): Promise<{ level: LevelData; document_: LevelDocument | null }> {
    if (builtIn) {
      return { level: builtIn.level, document_: null };
    }
    if (slug) {
      const document_ = await getLevel(slug);
      return { level: parseLevelData(document_.data), document_ };
    }
    try {
      const document_ = await getLevel(SAMPLE_LEVEL_SLUG);
      return { level: parseLevelData(document_.data), document_ };
    } catch {
      return { level: FALLBACK_LEVEL, document_: null };
    }
  }

  load()
    .then(async ({ level, document_ }) => {
      const { art, failed } = await loadLevelArt(level.assets, level.tileSize);
      if (disposed) return;

      title.textContent = builtIn?.name ?? document_?.name ?? "Sample level";
      byline.replaceChildren();
      if (document_?.author) byline.append(`by ${document_.author}`);
      if (document_?.published) {
        actions.append(leaderboardToggle);
        leaderboardBody.textContent = "Loading leaderboard...";
        void refreshLeaderboard(document_.slug);
        const playStats = el("span", { text: `${playsLabel(document_.plays)} · ${document_.clears ?? 0} ${document_.clears === 1 ? "clear" : "clears"}` });
        byline.append(playStats);
        if (document_.bestTimeMs != null) {
          byline.append(el("span", { text: ` · Best ${formatBestTime(document_.bestTimeMs)}` }));
        }
      }
      if (builtIn) byline.append("Learn the basics in about a minute");
      else if (!document_) byline.append("Built-in level (the server could not be reached)");
      if (slug) {
        void recordPlay(slug).then((result) => {
          if (disposed || !result || !document_?.published) return;
          const statsText = `${playsLabel(result.plays)} · ${document_.clears ?? 0} ${document_.clears === 1 ? "clear" : "clears"}`;
          const currentStats = byline.querySelector("span");
          if (currentStats) currentStats.textContent = statsText;
        });
      }
      if (failed.length > 0) status.textContent = "Some of this level's custom art could not be loaded, so the built-in art is shown instead.";

      if (slug) {
        const copy = el("button", { type: "button", class: "button button-quiet", text: "Copy link" });
        copy.addEventListener("click", async () => {
          const link = shareUrl(window.location.href, slug);
          try {
            await navigator.clipboard.writeText(link);
            copy.textContent = "Link copied";
          } catch {
            window.prompt("Copy this link:", link);
          }
          window.setTimeout(() => (copy.textContent = "Copy link"), 2000);
        });
        actions.append(copy);
        if (ctx.session && document_?.author === ctx.session.username) {
          actions.append(el("a", { class: "button button-quiet", href: editHash(slug), text: "Edit" }));
        }
      }
      if (builtIn) {
        actions.append(
          el("a", { class: "button button-quiet", href: "#browse", text: "Browse levels" }),
          el("a", { class: "button", href: "#editor", text: "Build your own level" }),
        );
      } else {
        actions.append(el("a", { class: "button", href: "#browse", text: "More levels" }));
      }

      game = createGame(frame, new PlayScene(level, art, undefined, (timeMs) => {
        if (!slug) return;
        void recordClear(slug, timeMs).then((result) => {
          if (disposed || !result) return;
          if (document_?.published) void refreshLeaderboard(slug);
          const clearCount = result.clears ?? 0;
          byline.replaceChildren(
            document_?.author ? `by ${document_.author} · ` : "",
            `${playsLabel(result.plays)} · ${clearCount} ${clearCount === 1 ? "clear" : "clears"}`,
            result.bestTimeMs != null ? ` · Best ${formatBestTime(result.bestTimeMs)}` : "",
          );
        });
      }));
      if (builtIn) {
        game.events.on(PLAYTEST_BEATEN, () => {
          status.replaceChildren(
            "You beat the tutorial. Next, ",
            el("a", { href: "#editor", text: "build your own level" }),
            " or ",
            el("a", { href: "#browse", text: "play one someone else made" }),
            ".",
          );
        });
      }
    })
    .catch((error: unknown) => {
      if (disposed) return;
      title.textContent = "Level not found";
      status.textContent = error instanceof Error ? error.message : "Could not load the level.";
      actions.append(el("a", { class: "button", href: "#browse", text: "Browse levels" }));
    });

  return () => {
    disposed = true;
    game?.destroy(true);
  };
}
