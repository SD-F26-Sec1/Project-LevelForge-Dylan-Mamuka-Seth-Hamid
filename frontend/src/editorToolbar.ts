
import type { Tool } from "./editorModel";
import { MAX_COLS, MIN_COLS } from "./editorModel";
import { EditorEvents, type EditorScene } from "./EditorScene";
import type { AssetSlot, LevelData, LevelDocument } from "./level";
import { ACCEPTED_IMAGE_TYPES, ASSET_SLOTS, MAX_ASSET_BYTES, uploadProblem } from "./customAssets";
import { PublishGate, hasGoal } from "./publishGate";

const TOOLS: { tool: Tool; label: string; key: string; swatch: string }[] = [
  { tool: "solid", label: "Ground", key: "1", swatch: "#4caf50" },
  { tool: "hazard", label: "Spikes", key: "2", swatch: "#c8ccd6" },
  { tool: "erase", label: "Erase", key: "3", swatch: "transparent" },
  { tool: "spawn", label: "Spawn", key: "4", swatch: "#f2c14e" },
  { tool: "checkpoint", label: "Checkpoint", key: "5", swatch: "#4aa3ff" },
  {
    tool: "goal",
    label: "Goal",
    key: "6",
    swatch:
      "repeating-conic-gradient(#fff 0 25%, #1b1f2a 0 50%) 0 0 / 6px 6px",
  },
];

const LENGTH_STEP = 10;

const PRELOADED_LEVEL_SLUGS = [
  "sample-hazards",
  "sample-hazards-2",
  "sample-level-with-more-ground-hazards-and-achievable-ending",
];

const PRELOADED_LEVEL_NAMES = [
  "sample level with more ground hazards and achievable ending",
];

export interface EditorToolbarActions {
  listLevels(): Promise<LevelDocument[]>;
  saveLevel(name: string): Promise<string>;
  loadLevel(slug: string): Promise<void>;
  /** Saves and publishes the level, then returns its share link. */
  publishLevel(name: string): Promise<string>;
  /** Uploads an image and uses it as the art for one part of the level. */
  uploadArt(slot: AssetSlot, file: File): Promise<void>;
  /** Full URL for an asset URI, used for the preview thumbnails. */
  assetUrl(uri: string): string;
  /** Launches a live playtest of the current level in an overlay. */
  playtestLevel(): void;
}

function button(label: string, title: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.textContent = label;
  el.title = title;
  return el;
}

function group(label?: string): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "toolbar-group";
  if (label) el.setAttribute("aria-label", label);
  return el;
}

export function mountEditorToolbar(
  container: HTMLElement,
  scene: EditorScene,
  actions: EditorToolbarActions,
  options: { initialName?: string } = {},
): { markPlaytestBeaten: (beaten?: LevelData) => void } {
  container.innerHTML = "";
  container.hidden = false;

  // ----- beat-before-publish gate -----
  const gate = new PublishGate();

  // ----- palette -----
  const palette = group("Tile palette");
  palette.setAttribute("role", "radiogroup");
  const toolButtons = new Map<Tool, HTMLButtonElement>();

  for (const { tool, label, key, swatch } of TOOLS) {
    const el = button("", `${label} tool, shortcut ${key}`);
    const chip = document.createElement("span");
    chip.className = "swatch";
    chip.style.background = swatch;

    if (tool === "erase") chip.classList.add("swatch-erase");

    el.append(chip, `${label} `);

    const hint = document.createElement("kbd");
    hint.textContent = key;
    el.append(hint);
    el.dataset.tool = tool;
    el.setAttribute("role", "radio");
    el.addEventListener("click", () => scene.setTool(tool));

    toolButtons.set(tool, el);
    palette.append(el);
  }

  // ----- history -----
  const history = group("History");
  const undoBtn = button("Undo", "Undo (Ctrl/Cmd+Z)");
  const redoBtn = button("Redo", "Redo (Ctrl/Cmd+Shift+Z)");
  const clearBtn = button("Clear", "Clear the level");

  undoBtn.addEventListener("click", () => scene.undo());
  redoBtn.addEventListener("click", () => scene.redo());

  clearBtn.addEventListener("click", () => {
    if (window.confirm("Clear the whole level? You can undo this.")) {
      scene.clearLevel();
    }
  });

  history.append(undoBtn, redoBtn, clearBtn);

  // ----- playtest -----
  const playtestGroup = group("Playtest");
  const playtestBtn = button("▶ Playtest", "Play your level as it is right now");
  playtestBtn.id = "playtest-btn";
  playtestBtn.addEventListener("click", () => actions.playtestLevel());
  playtestGroup.append(playtestBtn);

  // ----- length -----
  const length = group("Level length");
  const shorterBtn = button(
    `− ${LENGTH_STEP}`,
    `Make the level ${LENGTH_STEP} columns shorter`,
  );
  const longerBtn = button(
    `+ ${LENGTH_STEP}`,
    `Make the level ${LENGTH_STEP} columns longer`,
  );
  const lengthLabel = document.createElement("span");
  lengthLabel.className = "toolbar-label";

  shorterBtn.addEventListener("click", () => {
    if (!scene.resizeLevel(scene.getStats().columns - LENGTH_STEP)) {
      window.alert(
        "Move the spawn point left first: the level can't be cut shorter than where the player starts.",
      );
    }
  });

  longerBtn.addEventListener("click", () =>
    scene.resizeLevel(scene.getStats().columns + LENGTH_STEP),
  );

  length.append(shorterBtn, lengthLabel, longerBtn);

  // ----- save and load -----
  const actionsGroup = group("Level actions");
  actionsGroup.id = "editor-actions";

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.placeholder = "Level name";
  nameInput.maxLength = 120;
  nameInput.setAttribute("aria-label", "Level name");
  nameInput.value = options.initialName ?? "";

  // Prevent game keyboard controls from interfering with text input.
  nameInput.addEventListener("keydown", (event) => {
    event.stopPropagation();
  });

  const saveBtn = button("Save Level", "Save the current level");
  const levelSelect = document.createElement("select");
  levelSelect.setAttribute("aria-label", "Saved levels");
  const loadBtn = button("Load Level", "Load the selected saved level");
  const refreshBtn = button("↻", "Refresh saved levels");

  const publishBtn = button(
    "Publish",
    "Save this level, make it public and get a link to share",
  );

  // ----- share link (shown after publishing) -----
  const shareGroup = group("Share link");
  shareGroup.id = "editor-share";
  shareGroup.hidden = true;

  const shareInput = document.createElement("input");
  shareInput.type = "text";
  shareInput.readOnly = true;
  shareInput.setAttribute("aria-label", "Share link");
  shareInput.addEventListener("focus", () => shareInput.select());
  shareInput.addEventListener("keydown", (event) => event.stopPropagation());

  const copyBtn = button("Copy link", "Copy the share link");
  const openLink = document.createElement("a");
  openLink.textContent = "Play it";
  openLink.className = "toolbar-link";

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(shareInput.value);
      copyBtn.textContent = "Copied!";
    } catch {
      shareInput.focus();
      copyBtn.textContent = "Press Ctrl/Cmd+C";
    }
    window.setTimeout(() => (copyBtn.textContent = "Copy link"), 2000);
  });

  shareGroup.append(shareInput, copyBtn, openLink);

  const actionStatus = document.createElement("span");
  actionStatus.className = "toolbar-label";
  actionStatus.setAttribute("role", "status");

  async function refreshLevels(selectSlug?: string): Promise<void> {
    refreshBtn.disabled = true;
    actionStatus.textContent = "Refreshing levels...";

    try {
      const levels = await actions.listLevels();

      const customLevels = levels.filter((level) => {
        const slug = level.slug.toLowerCase();
        const name = level.name.trim().toLowerCase();

        return (
          !PRELOADED_LEVEL_SLUGS.includes(slug) &&
          !PRELOADED_LEVEL_NAMES.includes(name)
        );
      });

      levelSelect.innerHTML = "";

      if (customLevels.length === 0) {
        const option = document.createElement("option");
        option.value = "";
        option.textContent = "No saved levels yet";
        levelSelect.append(option);
      } else {
        for (const level of customLevels) {
          const option = document.createElement("option");
          option.value = level.slug;
          option.textContent = level.name;
          levelSelect.append(option);
        }

        // Select the level that was just saved, if provided.
        if (
          selectSlug &&
          customLevels.some((level) => level.slug === selectSlug)
        ) {
          levelSelect.value = selectSlug;
        }
      }

      actionStatus.textContent = `${customLevels.length} saved level(s)`;
    } catch (error) {
      levelSelect.innerHTML = "";

      const option = document.createElement("option");
      option.value = "";
      option.textContent = "Could not retrieve saved levels";
      levelSelect.append(option);

      actionStatus.textContent =
        error instanceof Error
          ? error.message
          : "Could not retrieve saved levels";
    } finally {
      refreshBtn.disabled = false;
      loadBtn.disabled = levelSelect.value === "";
    }
  }

  saveBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();

    if (!name) {
      actionStatus.textContent = "Enter a level name first.";
      nameInput.focus();
      return;
    }

    saveBtn.disabled = true;
    actionStatus.textContent = "Saving...";

    try {
      const savedSlug = await actions.saveLevel(name);

      // Refresh the list and select the level that was just saved.
      await refreshLevels(savedSlug);

      if (levelSelect.value === savedSlug) {
        actionStatus.textContent = "Level saved successfully!";
      }
    } catch (error) {
      actionStatus.textContent =
        error instanceof Error ? error.message : "Could not save level";
    } finally {
      saveBtn.disabled = false;
    }
  });

  loadBtn.addEventListener("click", async () => {
    const slug = levelSelect.value;

    if (!slug) {
      actionStatus.textContent = "Select a level first.";
      return;
    }

    loadBtn.disabled = true;
    actionStatus.textContent = "Loading...";

    try {
      await actions.loadLevel(slug);
      gate.reset();
      syncLevel();
      actionStatus.textContent = "Level loaded successfully!";
    } catch (error) {
      actionStatus.textContent =
        error instanceof Error ? error.message : "Could not load level";
    } finally {
      loadBtn.disabled = levelSelect.value === "";
    }
  });

  publishBtn.addEventListener("click", async () => {
    const name = nameInput.value.trim();

    if (!name) {
      actionStatus.textContent = "Enter a level name first.";
      nameInput.focus();
      return;
    }

    publishBtn.disabled = true;
    saveBtn.disabled = true;
    actionStatus.textContent = "Publishing...";

    try {
      const link = await actions.publishLevel(name);

      shareInput.value = link;
      openLink.href = link;
      shareGroup.hidden = false;

      const slug = new URL(link).hash.split("/").pop();
      await refreshLevels(slug ? decodeURIComponent(slug) : undefined);
      actionStatus.textContent = "Published! Anyone with the link can play it.";
    } catch (error) {
      actionStatus.textContent =
        error instanceof Error ? error.message : "Could not publish level";
    } finally {
      saveBtn.disabled = false;
      // Let the beat-before-publish gate decide, in case the level changed meanwhile.
      syncLevel();
    }
  });

  refreshBtn.addEventListener("click", () => {
    void refreshLevels();
  });

  levelSelect.addEventListener("change", () => {
    loadBtn.disabled = levelSelect.value === "";
  });

  actionsGroup.append(
    nameInput,
    saveBtn,
    publishBtn,
    levelSelect,
    loadBtn,
    refreshBtn,
    actionStatus,
  );

  // ----- info line -----
  const info = document.createElement("div");
  info.id = "editor-info";

  // ----- custom art (optional, closed by default) -----
  const artPanel = document.createElement("details");
  artPanel.id = "editor-art";

  const artSummary = document.createElement("summary");
  artSummary.textContent = "Custom art (optional)";

  const artHint = document.createElement("p");
  artHint.className = "art-hint";
  artHint.textContent =
    `Replace the built-in art with your own PNG, JPEG, GIF or WebP image ` +
    `(up to ${MAX_ASSET_BYTES / 1024} KB). Images are scaled to fit one tile. ` +
    `Log in to upload, then save or publish the level to keep your art.`;

  const artGrid = document.createElement("div");
  artGrid.className = "art-grid";

  const artStatus = document.createElement("span");
  artStatus.className = "toolbar-label";
  artStatus.setAttribute("role", "status");

  const artRows = new Map<AssetSlot, { preview: HTMLElement; reset: HTMLButtonElement }>();

  for (const { slot, label } of ASSET_SLOTS) {
    const row = document.createElement("div");
    row.className = "art-slot";

    const preview = document.createElement("span");
    preview.className = "art-preview";

    const name = document.createElement("span");
    name.className = "art-name";
    name.textContent = label;

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ACCEPTED_IMAGE_TYPES.join(",");
    fileInput.hidden = true;

    const upload = button("Upload", `Upload your own ${label.toLowerCase()} image`);
    const reset = button("Reset", `Go back to the built-in ${label.toLowerCase()} art`);

    upload.addEventListener("click", () => fileInput.click());

    fileInput.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      // Clear it so choosing the same file again still fires "change".
      fileInput.value = "";
      if (!file) return;

      const problem = uploadProblem(file);
      if (problem) {
        artStatus.textContent = problem;
        return;
      }

      upload.disabled = true;
      artStatus.textContent = `Uploading ${label.toLowerCase()} art...`;

      try {
        await actions.uploadArt(slot, file);
        artStatus.textContent = `${label} art updated. Save the level to keep it.`;
      } catch (error) {
        artStatus.textContent =
          error instanceof Error ? error.message : "Could not upload image";
      } finally {
        upload.disabled = false;
      }
    });

    reset.addEventListener("click", () => {
      scene.setCustomArt(slot, null);
      artStatus.textContent = `${label} is back to the built-in art.`;
    });

    row.append(preview, name, upload, reset, fileInput);
    artGrid.append(row);
    artRows.set(slot, { preview, reset });
  }

  artPanel.append(artSummary, artHint, artGrid, artStatus);

  container.append(palette, history, playtestGroup, length, actionsGroup, shareGroup, info, artPanel);

  // ----- scroll bar -----
  const scroll = document.getElementById(
    "editor-scroll",
  ) as HTMLInputElement | null;

  if (scroll) {
    scroll.hidden = false;
    scroll.min = "0";
    scroll.step = "1";
    scroll.addEventListener("input", () =>
      scene.scrollToX(Number(scroll.value)),
    );
  }

  // ----- keep everything in sync -----
  const syncTool = (active: Tool) => {
    toolButtons.forEach((el, tool) => {
      const selected = tool === active;
      el.classList.toggle("active", selected);
      el.setAttribute("aria-checked", String(selected));
    });
  };

  const syncLevel = () => {
    const stats = scene.getStats();
    const level = scene.getLevel();
    undoBtn.disabled = !scene.canUndo();
    redoBtn.disabled = !scene.canRedo();
    shorterBtn.disabled = stats.columns <= MIN_COLS;
    longerBtn.disabled = stats.columns >= MAX_COLS;
    lengthLabel.textContent = `Length: ${stats.columns}`;

    const checkpoints = `${stats.checkpoints} checkpoint${
      stats.checkpoints === 1 ? "" : "s"
    }`;

    info.textContent = stats.hasGoal
      ? `${checkpoints} · goal placed`
      : `${checkpoints} · no goal yet, place one with the Goal tool`;

    info.classList.toggle("warning", !stats.hasGoal);

    // Beat-before-publish gate: update Publish button state.
    const canPub = gate.canPublish(level);
    // Only override disabled when not currently in an async publish flow.
    if (!saveBtn.disabled) {
      publishBtn.disabled = !canPub;
    }
    publishBtn.title = canPub
      ? "Save this level, make it public and get a link to share"
      : hasGoal(level)
        ? "Beat your level in a playtest to unlock publishing"
        : "Place a goal tile, then beat your level to unlock publishing";

    syncArt();
  };

  const syncArt = () => {
    const assets = scene.getAssets();
    artRows.forEach(({ preview, reset }, slot) => {
      const uri = assets[slot];
      preview.replaceChildren();
      preview.classList.toggle("custom", Boolean(uri));
      if (uri) {
        const image = document.createElement("img");
        image.src = actions.assetUrl(uri);
        image.alt = "";
        preview.append(image);
      } else {
        preview.textContent = "Default";
      }
      reset.disabled = !uri;
    });
  };

  const syncScroll = (scrollX: number, max: number) => {
    if (!scroll) return;
    scroll.max = String(Math.round(max));
    scroll.value = String(Math.round(scrollX));
    scroll.disabled = max <= 0;
  };

  scene.events.on(EditorEvents.TOOL_CHANGED, syncTool);
  scene.events.on(EditorEvents.LEVEL_CHANGED, syncLevel);
  scene.events.on(EditorEvents.CAMERA_MOVED, syncScroll);

  syncTool(scene.getTool());
  syncLevel();
  syncScroll(0, scene.maxScroll());

  // Retrieve saved levels when the toolbar first appears.
  void refreshLevels();

  return {
    /** `beaten` is the playtest's copy of the level; Publish unlocks only while the editor still matches it. */
    markPlaytestBeaten: (beaten?: LevelData) => {
      gate.markBeaten(beaten ?? scene.getLevel());
      syncLevel();
    },
  };
}
