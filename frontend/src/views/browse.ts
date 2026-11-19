
import type { LevelDocument } from "../level";

import {
  listLevelReports,
  listPublishedLevels,
  reviewLevelReport,
  submitLevelReport,
  type LevelReport,
} from "../api";

import {
  byPopularity,
  matchesSearch,
  newestFirst,
} from "../levelLists";

import { el } from "../ui/dom";
import { levelGrid } from "../ui/levelCard";
import type { Cleanup, ViewContext } from "./types";

type Sort = "popular" | "newest";

/** Public gallery with search, sorting, reporting, and moderator review. */
export function browseView(
  root: HTMLElement,
  ctx: ViewContext
): Cleanup {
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
    const button = el("button", {
      type: "button",
      class: "segment",
      text: value === "popular" ? "Most played" : "Newest",
    });

    button.addEventListener("click", () => {
      sort = value;
      render();
    });

    return { value, button };
  });

  const results = el(
    "div",
    { class: "browse-results" },
    el("p", {
      class: "muted",
      text: "Loading levels...",
    })
  );

  const feedback = el("p", {
    class: "browse-feedback",
    role: "status",
  });

  const moderation = el("section", {
    class: "moderation-panel",
    "aria-label": "Moderation reports",
  });

  root.append(
    el(
      "div",
      { class: "page-width" },

      el(
        "header",
        { class: "page-head" },

        el(
          "div",
          {},
          el("h1", { text: "Browse levels" }),
          el("p", {
            class: "lede",
            text: "Search published levels by title or creator, then sort by popularity or newest.",
          })
        ),

        !ctx.session &&
          el(
            "div",
            { class: "page-actions" },
            el("a", {
              class: "button",
              href: "#signup",
              text: "Publish your own",
            })
          )
      ),

      el(
        "div",
        { class: "browse-controls" },
        search,
        el(
          "div",
          {
            class: "segmented",
            role: "group",
            "aria-label": "Sort levels",
          },
          ...sortButtons.map(({ button }) => button)
        )
      ),

      feedback,
      results,
      moderation
    )
  );

  function reportLevel(level: LevelDocument): void {
    if (!ctx.session) {
      feedback.textContent = "Log in to report a level.";
      return;
    }

    const reason = window.prompt(
      `Why are you reporting "${level.name}"? Please explain in at least 10 characters.`
    );

    if (reason === null) {
      return;
    }

    const trimmed = reason.trim();

    if (trimmed.length < 10 || trimmed.length > 1000) {
      feedback.textContent =
        "Your reason must be between 10 and 1000 characters.";
      return;
    }

    feedback.textContent = "Submitting report...";

    void submitLevelReport(level.slug, trimmed)
      .then(() => {
        if (!disposed) {
          feedback.textContent =
            "Thank you. Your report was submitted for moderator review.";
        }
      })
      .catch((error: unknown) => {
        if (!disposed) {
          feedback.textContent =
            error instanceof Error
              ? error.message
              : "Could not submit report.";
        }
      });
  }

  function render(): void {
    sortButtons.forEach(({ value, button }) => {
      button.classList.toggle("active", value === sort);
      button.setAttribute(
        "aria-pressed",
        String(value === sort)
      );
    });

    const query = search.value.trim();

    const sorted =
      sort === "popular"
        ? byPopularity(levels)
        : newestFirst(levels);

    const shown = query
      ? sorted.filter((level) => matchesSearch(level, query))
      : sorted;

    const empty = query
      ? `No levels match "${query}".`
      : "Nobody has published a level yet.";

    results.replaceChildren(
      levelGrid(
        shown,
        empty,
        {
          onReport: ctx.session ? reportLevel : undefined,
        }
      )
    );
  }

  function renderModerationReports(
    reports: LevelReport[]
  ): void {
    moderation.replaceChildren();

    if (reports.length === 0) {
      return;
    }

    moderation.append(
      el("h2", { text: "Moderation queue" }),
      el("p", {
        class: "muted",
        text: "Reports are visible only to configured moderators.",
      })
    );

    for (const report of reports) {
      const status = el("select", {
        "aria-label": `Status for report ${report.id}`,
      });

      const statuses = [
        "UNDER_REVIEW",
        "RESOLVED",
        "REJECTED",
      ] as const;

      for (const value of statuses) {
        status.append(
          el("option", {
            value,
            text: value.replace("_", " "),
          })
        );
      }

      status.value =
        report.status === "OPEN"
          ? "UNDER_REVIEW"
          : report.status;

      const note = el("input", {
        type: "text",
        maxlength: "1000",
        placeholder: "Moderator note (optional)",
        "aria-label": `Moderator note for report ${report.id}`,
      });

      note.value = report.moderatorNote ?? "";

      const unpublish = el("input", {
        type: "checkbox",
        "aria-label": `Unpublish ${report.levelName}`,
      });

      const unpublishLabel = el(
        "label",
        { class: "moderation-check" },
        unpublish,
        " Unpublish this level"
      );

      const save = el("button", {
        type: "button",
        class: "button button-small",
        text: "Save review",
      });

      const row = el(
        "article",
        { class: "moderation-report" },

        el(
          "div",
          { class: "moderation-report-heading" },
          el("strong", {
            text: `${report.levelName} (#${report.id})`,
          }),
          el("span", {
            class: "badge",
            text: report.status.replace("_", " "),
          })
        ),

        el("p", {
          text: `Reported by ${report.reporter} · ${new Date(report.createdAt).toLocaleString()}`,
        }),

        el("p", {
          class: "moderation-reason",
          text: report.reason,
        }),

        el(
          "div",
          { class: "moderation-actions" },
          status,
          note,
          unpublishLabel,
          save
        )
      );

      save.addEventListener("click", async () => {
        save.disabled = true;

        try {
          await reviewLevelReport(
            report.id,
            status.value as
              | "UNDER_REVIEW"
              | "RESOLVED"
              | "REJECTED",
            note.value,
            unpublish.checked
          );

          feedback.textContent =
            `Report #${report.id} updated.`;

          await refreshModeration();

          if (unpublish.checked) {
            levels = await listPublishedLevels();
            render();
          }
        } catch (error) {
          feedback.textContent =
            error instanceof Error
              ? error.message
              : "Could not update report.";
        } finally {
          save.disabled = false;
        }
      });

      moderation.append(row);
    }
  }

  async function refreshModeration(): Promise<void> {
    if (!ctx.session) {
      return;
    }

    try {
      const reports = await listLevelReports();

      if (!disposed) {
        renderModerationReports(reports);
      }
    } catch {
      // A 403 means this user is not an authorized moderator.
      if (!disposed) {
        moderation.replaceChildren();
      }
    }
  }

  search.addEventListener("input", render);

  listPublishedLevels()
    .then((published) => {
      if (disposed) {
        return;
      }

      levels = published;
      render();
    })
    .catch((error: unknown) => {
      if (disposed) {
        return;
      }

      results.replaceChildren(
        el("div", {
          class: "empty-state error",
          text:
            error instanceof Error
              ? `${error.message} Check that the backend is running.`
              : "Could not load levels.",
        })
      );
    });

  void refreshModeration();

  return () => {
    disposed = true;
  };
}
