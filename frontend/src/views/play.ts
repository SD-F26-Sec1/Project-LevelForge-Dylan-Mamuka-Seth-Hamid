import Phaser from "phaser";
import { PlayScene } from "../PlayScene";
import { API_BASE, SAMPLE_LEVEL_SLUG, getLevel, parseLevelData, recordPlay } from "../api";
import { loadLevelArt } from "../assetLoader";
import { createGame } from "../game";
import { FALLBACK_LEVEL, type LevelData, type LevelDocument } from "../level";
import { playsLabel } from "../levelLists";
import { editHash } from "../router";
import { shareUrl } from "../sharing";
import { el } from "../ui/dom";
import type { Cleanup, ViewContext } from "./types";

function legendItem(keys: string[], action: string): HTMLElement {
  const item = el("li");
  keys.forEach((key, index) => {
    if (index > 0) item.append(" or ");
    item.append(el("kbd", { text: key }));
  });
  item.append(` ${action}`);
  return item;
}

/** One level, big, with its name, creator and controls. #play with no slug plays the sample level. */
export function playView(root: HTMLElement, ctx: ViewContext, slug: string | null): Cleanup {
  let disposed = false;
  let game: Phaser.Game | null = null;

  const title = el("h1", { text: "Loading level..." });
  const byline = el("p", { class: "play-byline" });
  const actions = el("div", { class: "page-actions" });
  const frame = el("div", { class: "game-frame" });
  const status = el("p", { class: "play-status", role: "status" });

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
      frame,
      status,
      legend,
    ),
  );

  async function load(): Promise<{ level: LevelData; document_: LevelDocument | null }> {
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
      const { art, failed } = await loadLevelArt(level.assets, API_BASE, level.tileSize);
      if (disposed) return;

      title.textContent = document_?.name ?? "Sample level";
      byline.replaceChildren();
      if (document_?.author) byline.append(`by ${document_.author}`);
      if (document_?.published) byline.append(el("span", { text: playsLabel((document_.plays ?? 0) + (slug ? 1 : 0)) }));
      if (!document_) byline.append("Built-in level (the server could not be reached)");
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
        void recordPlay(slug);
      }
      actions.append(el("a", { class: "button", href: "#browse", text: "More levels" }));

      game = createGame(frame, new PlayScene(level, art));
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
