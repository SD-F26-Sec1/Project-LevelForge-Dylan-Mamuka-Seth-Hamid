import type { LevelData, LevelDocument } from "../level";
import { parseLevelData } from "../api";
import { playsLabel } from "../levelLists";
import { editHash } from "../router";
import { playHash } from "../sharing";
import { el } from "./dom";
import { levelThumbnail } from "./tileArt";

type LevelCardOptions = {
  mine?: boolean;
  onReport?: (level: LevelDocument) => void;
  onDelete?: (level: LevelDocument) => void;
};

/** A level in a grid: thumbnail, name, creator, plays and actions. */
export function levelCard(
  level: LevelDocument,
  options: LevelCardOptions = {}
): HTMLElement {
  let data: LevelData | null = null;

  try {
    data = parseLevelData(level.data);
  } catch {
    // Show the card without a picture.
  }

  const playLink = playHash(level.slug);
  const thumb = el("a", {
    class: "level-thumb",
    href: playLink,
    "aria-label": `Play ${level.name}`,
  });

  if (data) {
    thumb.append(levelThumbnail(data));
  }

  const meta = el("p", { class: "level-meta" });

  if (!options.mine) {
    meta.append(
      el("span", {
        text: level.author ? `by ${level.author}` : "Sample level",
      })
    );
  }

  if (level.published) {
    meta.append(
      el("span", {
        text: `${playsLabel(level.plays)} · ${level.clears ?? 0} ${level.clears === 1 ? "clear" : "clears"}${level.bestTimeMs != null ? ` · Best ${(level.bestTimeMs / 1000).toFixed(1)}s` : ""}`,
      })
    );
  } else {
    meta.append(
      el("span", {
        class: "badge badge-draft",
        text: "Draft",
      })
    );
  }

  const actions = el("div", { class: "level-actions" });

  actions.append(
    el("a", {
      class: "button button-small",
      href: playLink,
      text: "Play",
    })
  );

  if (options.mine) {
    actions.append(
      el("a", {
        class: "button button-small button-quiet",
        href: editHash(level.slug),
        text: "Edit",
      })
    );

    if (options.onDelete) {
      const deleteButton = el("button", {
        type: "button",
        class: "button button-small button-quiet",
        text: "Delete",
      });

      deleteButton.addEventListener("click", () => {
        options.onDelete?.(level);
      });

      actions.append(deleteButton);
    }
  }

  if (options.onReport && level.published) {
    const reportButton = el("button", {
      type: "button",
      class: "button button-small button-quiet",
      text: "Report",
    });

    reportButton.addEventListener("click", () => {
      options.onReport?.(level);
    });

    actions.append(reportButton);
  }

  return el(
    "article",
    { class: "level-card" },
    thumb,
    el(
      "div",
      { class: "level-card-body" },
      el(
        "h3",
        {},
        el("a", {
          href: playLink,
          text: level.name || "Untitled level",
        })
      ),
      meta,
      actions
    )
  );
}

/** A grid of level cards, or a message when there are none. */
export function levelGrid(
  levels: LevelDocument[],
  empty: Node | string,
  options: LevelCardOptions = {}
): HTMLElement {
  if (levels.length === 0) {
    return el("div", { class: "empty-state" }, empty);
  }

  return el(
    "div",
    { class: "level-grid" },
    ...levels.map((level) => levelCard(level, options))
  );
}
