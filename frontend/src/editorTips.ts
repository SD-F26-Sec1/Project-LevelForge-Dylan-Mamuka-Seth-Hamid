import type { KeyValueStore } from "./sharing";

/**
 * The "How to play / how to build" panel opens by itself the first time
 * someone opens the editor in this browser. After it is closed once it only
 * opens from the Tips button.
 */
export const EDITOR_TIPS_KEY = "levelforge.editorTipsSeen";

export interface TipSection {
  title: string;
  points: string[];
}

export const EDITOR_TIPS: TipSection[] = [
  {
    title: "Build",
    points: [
      "Pick a tool in the toolbar or press 1 to 6: Ground, Spikes, Erase, Spawn, Checkpoint and Goal.",
      "Click or drag on the grid to paint. Right-click erases. Ctrl/Cmd+Z undoes.",
      "Every level needs a spawn (where you start) and one goal (the checkered flag). Checkpoints are optional.",
      "Paint near the right edge to make the level longer, and scroll with the mouse wheel or the bar under the level.",
    ],
  },
  {
    title: "Play",
    points: [
      "Click ▶ Playtest to play your level right away. Your edits are safe while you test.",
      "Arrow keys move, Up or Space jumps, R restarts. A game controller works too.",
      "Spikes and pits send you back to the last checkpoint you touched. Esc closes the playtest.",
    ],
  },
  {
    title: "Share",
    points: [
      "Beat your level in a playtest to unlock Publish. Changing the level locks it again until you beat the new version.",
      "Log in, give the level a name and click Publish. You get a link anyone can open to play it.",
    ],
  },
];

function browserStore(): KeyValueStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** True until the tips have been closed once in this browser (or when storage is unavailable). */
export function shouldShowEditorTips(store: KeyValueStore | null = browserStore()): boolean {
  try {
    return store?.getItem(EDITOR_TIPS_KEY) !== "1";
  } catch {
    return true;
  }
}

/** Remembers that the tips were seen, so they don't open by themselves again. */
export function markEditorTipsSeen(store: KeyValueStore | null = browserStore()): void {
  try {
    store?.setItem(EDITOR_TIPS_KEY, "1");
  } catch {
    // Storage can be full or blocked; the tips will just show again next time.
  }
}
