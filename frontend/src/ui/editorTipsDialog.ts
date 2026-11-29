import { EDITOR_TIPS } from "../editorTips";
import { TUTORIAL_HASH } from "../tutorialLevel";
import { el } from "./dom";

/**
 * Shows the "How to build and play" tips as a modal dialog over the editor.
 * `onClose` runs once, however the dialog is closed (button, Esc, or leaving
 * the page). Returns a function that closes it.
 */
export function openEditorTips(onClose: () => void): () => void {
  const startButton = el("button", { type: "button", class: "button", text: "Start building" });

  const dialog = el(
    "dialog",
    { id: "editor-tips", "aria-labelledby": "editor-tips-title" },
    el("h2", { id: "editor-tips-title", text: "How to build and play" }),
    el("p", { class: "editor-tips-lede", text: "A quick tour of the editor. Open it again any time with the Tips button." }),
    el(
      "div",
      { class: "editor-tips-sections" },
      ...EDITOR_TIPS.map((section) =>
        el(
          "section",
          { class: "editor-tips-section" },
          el("h3", { text: section.title }),
          el("ul", {}, ...section.points.map((point) => el("li", { text: point }))),
        ),
      ),
    ),
    el(
      "div",
      { class: "editor-tips-actions" },
      el("a", { class: "button button-quiet", href: TUTORIAL_HASH, text: "Play the tutorial level first" }),
      startButton,
    ),
  );

  let closed = false;
  const finish = () => {
    if (closed) return;
    closed = true;
    if (dialog.open) dialog.close();
    dialog.remove();
    onClose();
  };

  startButton.addEventListener("click", finish);
  // Esc closes a modal dialog on its own; this catches that too.
  dialog.addEventListener("close", finish);

  document.body.append(dialog);
  dialog.showModal();
  startButton.focus();

  return finish;
}
