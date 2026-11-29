import { deleteLevel, listLevels } from "../api";
import { byPopularity, creatorStats, levelsBy, newestFirst, playsLabel } from "../levelLists";
import { TUTORIAL_HASH } from "../tutorialLevel";
import { el } from "../ui/dom";
import { levelGrid } from "../ui/levelCard";
import type { Cleanup, ViewContext } from "./types";

const POPULAR_COUNT = 8;
const RECENT_COUNT = 4;

function section(title: string, body: HTMLElement, extra?: HTMLElement): HTMLElement {
  return el("section", { class: "home-section" }, el("div", { class: "section-head" }, el("h2", { text: title }), extra), body);
}

/** The logged-in dashboard: popular levels, the user's own levels, and new ones. */
export function homeView(root: HTMLElement, ctx: ViewContext): Cleanup {
  let disposed = false;
  const username = ctx.session?.username ?? "";
  const stats = el("p", { class: "home-stats", text: "Loading your levels..." });
  const head = el(
    "header",
    { class: "page-head" },
    el("div", {}, el("h1", { text: `Welcome back, ${username}` }), stats),
    el("div", { class: "page-actions" },
      el("a", { class: "button button-quiet", href: TUTORIAL_HASH, text: "Start here: tutorial" }),
      el("a", { class: "button", href: "#editor", text: "New level" }),
      el("a", { class: "button button-quiet", href: "#browse", text: "Browse levels" }),
    ),
  );
  const body = el("div", { class: "home-body" });
  root.append(el("div", { class: "page-width" }, head, body));

  async function renderDashboard(): Promise<void> {
    const levels = await listLevels();
    if (disposed) return;
    const mine = levelsBy(levels, username);
    const { saved, published, plays } = creatorStats(levels, username);
    stats.textContent = saved === 0
      ? "You haven't saved a level yet."
      : `You have ${saved} saved ${saved === 1 ? "level" : "levels"}, ${published} published, with ${playsLabel(plays)} so far.`;
    body.replaceChildren(
      section("Popular levels", levelGrid(byPopularity(levels).slice(0, POPULAR_COUNT), "Nobody has published a level yet. Yours could be the first."),
        el("a", { class: "section-link", href: "#browse", text: "See all" })),
      section("Your levels",
        levelGrid(mine, el("span", {}, "Levels you save show up here. ", el("a", { href: "#editor", text: "Start one in the editor." })),
          { mine: true, onDelete: async (level) => {
            if (!window.confirm(`Delete "${level.name}" permanently? This cannot be undone.`)) return;
            try {
              await deleteLevel(level.slug);
              await renderDashboard();
            } catch (error) {
              window.alert(error instanceof Error ? error.message : "Could not delete level.");
            }
          } })),
      section("Recently published", levelGrid(newestFirst(levels).slice(0, RECENT_COUNT), "Nothing published yet.")),
    );
  }

  renderDashboard().catch((error: unknown) => {
    if (disposed) return;
    stats.textContent = "";
    body.replaceChildren(el("div", { class: "empty-state error", text: error instanceof Error ? `${error.message} Check that the backend is running.` : "Could not load levels." }));
  });

  return () => { disposed = true; };
}
