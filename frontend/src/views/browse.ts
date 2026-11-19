import type { LevelDocument } from "../level";
import { listPublishedLevels } from "../api";
import { byPopularity, matchesSearch, newestFirst } from "../levelLists";
import { el } from "../ui/dom";
import { levelGrid } from "../ui/levelCard";
import type { Cleanup, ViewContext } from "./types";

type Sort = "popular" | "newest";

/** Every published level, with search and a popular/newest sort. */
export function browseView(root: HTMLElement, ctx: ViewContext): Cleanup {
  let disposed = false;
  let levels: LevelDocument[] = [];
  let sort: Sort = "popular";

  const search = el("input", {
    type: "search",
    class: "search-input",
    placeholder: "Search by level or creator",
    "aria-label": "Search levels",
  });
  const sortButtons = (["popular", "newest"] as Sort[]).map((value) => {
    const button = el("button", { type: "button", class: "segment", text: value === "popular" ? "Most played" : "Newest" });
    button.addEventListener("click", () => {
      sort = value;
      render();
    });
    return { value, button };
  });
  const results = el("div", { class: "browse-results" }, el("p", { class: "muted", text: "Loading levels..." }));

  root.append(
    el(
      "div",
      { class: "page-width" },
      el(
        "header",
        { class: "page-head" },
        el("div", {}, el("h1", { text: "Browse levels" }), el("p", { class: "lede", text: "Every level people have published. Pick one to play it." })),
        !ctx.session && el("div", { class: "page-actions" }, el("a", { class: "button", href: "#signup", text: "Publish your own" })),
      ),
      el(
        "div",
        { class: "browse-controls" },
        search,
        el("div", { class: "segmented", role: "group", "aria-label": "Sort levels" }, ...sortButtons.map(({ button }) => button)),
      ),
      results,
    ),
  );

  function render(): void {
    sortButtons.forEach(({ value, button }) => {
      button.classList.toggle("active", value === sort);
      button.setAttribute("aria-pressed", String(value === sort));
    });
    const query = search.value.trim();
    const sorted = sort === "popular" ? byPopularity(levels) : newestFirst(levels);
    const shown = query ? sorted.filter((level) => matchesSearch(level, query)) : sorted;
    const empty = query ? `No levels match "${query}".` : "Nobody has published a level yet.";
    results.replaceChildren(levelGrid(shown, empty));
  }

  search.addEventListener("input", render);

  listPublishedLevels()
    .then((published) => {
      if (disposed) return;
      levels = published;
      render();
    })
    .catch((error: unknown) => {
      if (disposed) return;
      results.replaceChildren(
        el("div", { class: "empty-state error", text: error instanceof Error ? `${error.message} Check that the backend is running.` : "Could not load levels." }),
      );
    });

  return () => {
    disposed = true;
  };
}
