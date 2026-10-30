import type { Tool } from "./editorModel";
import { MAX_COLS, MIN_COLS } from "./editorModel";
import { EditorEvents, type EditorScene } from "./EditorScene";

const TOOLS: { tool: Tool; label: string; key: string; swatch: string }[] = [
  { tool: "solid", label: "Ground", key: "1", swatch: "#4caf50" },
  { tool: "hazard", label: "Spikes", key: "2", swatch: "#c8ccd6" },
  { tool: "erase", label: "Erase", key: "3", swatch: "transparent" },
  { tool: "spawn", label: "Spawn", key: "4", swatch: "#f2c14e" },
  { tool: "checkpoint", label: "Checkpoint", key: "5", swatch: "#4aa3ff" },
  { tool: "goal", label: "Goal", key: "6", swatch: "repeating-conic-gradient(#fff 0 25%, #1b1f2a 0 50%) 0 0 / 6px 6px" },
];

const LENGTH_STEP = 10;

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

/**
 * Builds the editor's HTML controls: the tool palette, undo/redo/clear, level
 * length, an info line and a scroll bar under the canvas. It also leaves an
 * empty #editor-actions group where other features (save, load, playtest)
 * can add their own buttons.
 */
export function mountEditorToolbar(container: HTMLElement, scene: EditorScene): void {
  container.innerHTML = "";
  container.hidden = false;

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

  // ----- length -----
  const length = group("Level length");
  const shorterBtn = button(`− ${LENGTH_STEP}`, `Make the level ${LENGTH_STEP} columns shorter`);
  const longerBtn = button(`+ ${LENGTH_STEP}`, `Make the level ${LENGTH_STEP} columns longer`);
  const lengthLabel = document.createElement("span");
  lengthLabel.className = "toolbar-label";
  shorterBtn.addEventListener("click", () => {
    if (!scene.resizeLevel(scene.getStats().columns - LENGTH_STEP)) {
      window.alert("Move the spawn point left first: the level can't be cut shorter than where the player starts.");
    }
  });
  longerBtn.addEventListener("click", () => scene.resizeLevel(scene.getStats().columns + LENGTH_STEP));
  length.append(shorterBtn, lengthLabel, longerBtn);

  // ----- slot for save / load / playtest -----
  const actions = group("Level actions");
  actions.id = "editor-actions";

  // ----- info line -----
  const info = document.createElement("div");
  info.id = "editor-info";

  container.append(palette, history, length, actions, info);

  // ----- scroll bar under the canvas -----
  const scroll = document.getElementById("editor-scroll") as HTMLInputElement | null;
  if (scroll) {
    scroll.hidden = false;
    scroll.min = "0";
    scroll.step = "1";
    scroll.addEventListener("input", () => scene.scrollToX(Number(scroll.value)));
  }

  // ----- keep everything in sync with the scene -----
  const syncTool = (active: Tool) => {
    toolButtons.forEach((el, tool) => {
      const selected = tool === active;
      el.classList.toggle("active", selected);
      el.setAttribute("aria-checked", String(selected));
    });
  };
  const syncLevel = () => {
    const stats = scene.getStats();
    undoBtn.disabled = !scene.canUndo();
    redoBtn.disabled = !scene.canRedo();
    shorterBtn.disabled = stats.columns <= MIN_COLS;
    longerBtn.disabled = stats.columns >= MAX_COLS;
    lengthLabel.textContent = `Length: ${stats.columns}`;
    const checkpoints = `${stats.checkpoints} checkpoint${stats.checkpoints === 1 ? "" : "s"}`;
    info.textContent = stats.hasGoal
      ? `${checkpoints} · goal placed`
      : `${checkpoints} · no goal yet, place one with the Goal tool`;
    info.classList.toggle("warning", !stats.hasGoal);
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
}
