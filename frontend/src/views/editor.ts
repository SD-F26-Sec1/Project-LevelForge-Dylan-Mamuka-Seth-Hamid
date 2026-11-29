import { EditorScene } from "../EditorScene";
import { PlayScene } from "../PlayScene";
import { API_BASE, getLevel, listLevels, parseLevelData, publishLevel, saveLevel, uploadAsset } from "../api";
import { loadLevelArt } from "../assetLoader";
import { assetUrl } from "../customAssets";
import { markEditorTipsSeen, shouldShowEditorTips } from "../editorTips";
import { mountEditorToolbar } from "../editorToolbar";
import { createGame } from "../game";
import { editableLevels } from "../levelLists";
import { editHash } from "../router";
import { loadSession, shareUrl } from "../sharing";
import { el } from "../ui/dom";
import { openEditorTips } from "../ui/editorTipsDialog";
import type { Cleanup, ViewContext } from "./types";

/** The level editor on its own page. #editor/slug opens a saved level. */
export function editorView(root: HTMLElement, ctx: ViewContext, slug: string | null): Cleanup {
  let disposed = false;
  let closeTips: (() => void) | null = null;

  const status = el("p", { class: "editor-status", role: "status", text: slug ? "Loading level..." : "New level" });
  const toolbar = el("div", { id: "editor-toolbar", hidden: true });
  const frame = el("div", { class: "game-frame editor-frame" });
  const scroll = el("input", {
    id: "editor-scroll",
    type: "range",
    min: "0",
    max: "0",
    value: "0",
    hidden: true,
    "aria-label": "Scroll through level",
  });
  // Enabled once the editor has loaded, since the tips pause it while they are open.
  const tipsButton = el("button", {
    type: "button",
    class: "button button-quiet button-small",
    text: "Tips",
    title: "How to build, play and share a level",
    "aria-haspopup": "dialog",
    disabled: true,
  });

  root.append(
    el(
      "div",
      { class: "page-wide" },
      el(
        "header",
        { class: "page-head editor-head" },
        el("div", { class: "editor-title" }, el("h1", { text: "Level editor" }), status),
        el(
          "div",
          { class: "editor-head-side" },
          !ctx.session &&
            el("p", { class: "editor-login-hint" }, el("a", { href: "#login", text: "Log in" }), " to publish, upload art and keep your levels in your account."),
          tipsButton,
        ),
      ),
      toolbar,
      frame,
      scroll,
      el("p", {
        class: "editor-help",
        text: "Click or drag to paint, right-click to erase. Keys 1 to 6 switch tools and Ctrl/Cmd+Z undoes. Scroll with the mouse wheel, arrow keys, middle-click drag or the bar under the level. Painting near the right edge makes the level longer.",
      }),
    ),
  );

  const scene = new EditorScene();
  const game = createGame(frame, scene);

  /** Opens the tips panel. The editor ignores keys and clicks until it is closed. */
  function showTips(): void {
    if (closeTips || disposed) return;
    scene.pauseEditing();
    closeTips = openEditorTips(() => {
      closeTips = null;
      markEditorTipsSeen();
      if (!disposed) scene.resumeEditing();
    });
  }
  tipsButton.addEventListener("click", showTips);

  /** Keeps the address bar on the level being edited, so a refresh reopens it. */
  const rememberSlug = (saved: string) => history.replaceState(null, "", editHash(saved));

  async function openLevel(levelSlug: string): Promise<string> {
    const document_ = await getLevel(levelSlug);
    const level = parseLevelData(document_.data);
    const { art } = await loadLevelArt(level.assets, level.tileSize);
    if (!disposed) {
      scene.loadLevel(level, art);
      rememberSlug(levelSlug);
      status.textContent = `Editing "${document_.name}"`;
    }
    return document_.name;
  }

  void scene.ready.then(async () => {
    let initialName = "";
    if (slug) {
      try {
        initialName = await openLevel(slug);
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : "Could not load the level.";
      }
    }
    if (disposed) return;

    const toolbarControls = mountEditorToolbar(
      toolbar,
      scene,
      {
        listLevels: async () => editableLevels(await listLevels(), loadSession()?.username ?? null),
        async saveLevel(name) {
          const saved = await saveLevel(scene.getLevel(), name, (existing) =>
            window.confirm(`A level named "${existing}" already exists. Do you want to overwrite it?`),
          );
          rememberSlug(saved);
          status.textContent = `Editing "${name}"`;
          return saved;
        },
        async loadLevel(levelSlug) {
          await openLevel(levelSlug);
        },
        async publishLevel(name) {
          if (!loadSession()) throw new Error("Log in to publish levels.");
          if (!scene.getStats().hasGoal) throw new Error("Place a goal before publishing.");
          const saved = await saveLevel(scene.getLevel(), name, (existing) =>
            window.confirm(`A level named "${existing}" already exists. Do you want to overwrite it?`),
          );
          await publishLevel(saved);
          rememberSlug(saved);
          return shareUrl(window.location.href, saved);
        },
        async uploadArt(slot, file) {
          const uri = await uploadAsset(file);
          const { art } = await loadLevelArt({ [slot]: uri }, scene.getLevel().tileSize);
          const canvas = art[slot];
          if (!canvas) throw new Error("The image uploaded but could not be shown. Try a different file.");
          scene.setCustomArt(slot, uri, canvas);
        },
        assetUrl: (uri) => assetUrl(API_BASE, uri),
        playtestLevel() {
          const levelSnapshot = scene.getLevel();
          const artSnapshot = scene.getArt();

          const overlay = document.createElement("dialog");
          overlay.id = "playtest-overlay";
          overlay.setAttribute("aria-label", "Playtest");

          const closeButton = document.createElement("button");
          closeButton.type = "button";
          closeButton.id = "playtest-close";
          closeButton.textContent = "✕ Close playtest";

          const gameHost = document.createElement("div");
          gameHost.id = "playtest-game";

          overlay.append(closeButton, gameHost);
          document.body.append(overlay);
          overlay.showModal();
          scene.pauseEditing();

          // Mark the copy that was actually played, not whatever the editor holds now.
          const playtestScene = new PlayScene(levelSnapshot, artSnapshot, (beaten) => {
            toolbarControls.markPlaytestBeaten(beaten);
          });
          const playtestGame = createGame(gameHost, playtestScene);

          let closed = false;
          const closePlaytest = () => {
            if (closed) return;
            closed = true;
            playtestGame.destroy(true);
            overlay.remove();
            scene.resumeEditing();
          };

          closeButton.addEventListener("click", closePlaytest);
          overlay.addEventListener("cancel", closePlaytest);
        },
      },
      { initialName },
    );

    tipsButton.disabled = false;
    // First visit to the editor in this browser: explain how it works.
    if (shouldShowEditorTips()) showTips();
  });

  return () => {
    disposed = true;
    closeTips?.();
    game.destroy(true);
  };
}
