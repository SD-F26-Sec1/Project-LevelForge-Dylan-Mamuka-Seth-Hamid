import { TUTORIAL_HASH } from "../tutorialLevel";
import { el } from "../ui/dom";
import { pixelWordmark } from "../ui/pixelText";
import { playerImage } from "../ui/tileArt";
import type { ViewContext } from "./types";

function feature(image: string, alt: string, title: string, text: string): HTMLElement {
  return el(
    "section",
    { class: "feature" },
    el("img", { class: "feature-shot", src: image, alt, loading: "lazy", width: "1280", height: "720" }),
    el("div", { class: "feature-text" }, el("h2", { text: title }), el("p", { text })),
  );
}

/** The page logged-out visitors see first. */
export function aboutView(root: HTMLElement, ctx: ViewContext): void {
  const player = playerImage();
  const hero = el(
    "section",
    { class: "hero" },
    el(
      "div",
      { class: "hero-inner" },
      el("h1", { class: "hero-title" }, pixelWordmark("LEVELFORGE", "LevelForge")),
      el("p", { class: "hero-lede", text: "Build a platformer level in your browser, then send the link to a friend. No downloads, no game engine to learn." }),
      el(
        "div",
        { class: "hero-actions" },
        el("a", { class: "button button-large", href: ctx.session ? "#editor" : "#signup", text: ctx.session ? "Build a level" : "Create an account" }),
        el("a", { class: "button button-large button-quiet", href: TUTORIAL_HASH, text: "Start here: play the tutorial" }),
      ),
    ),
    el("div", { class: "ground-strip hero-ground" }, el("div", { class: "hero-player" }, player)),
  );

  const features = el(
    "div",
    { class: "features page-width" },
    feature(
      "/about/editor.png",
      "The LevelForge editor with a level being built from ground tiles, spikes, checkpoints and a goal flag",
      "Paint a level with your mouse",
      "Pick ground, spikes, checkpoints and a goal, then click and drag. Undo anything, stretch the level as long as you like, and swap in your own art if you want a different look.",
    ),
    feature(
      "/about/play.png",
      "A level being played: the gold player jumping between grass platforms under a night sky",
      "Play it the moment it's built",
      "Run, jump and respawn at checkpoints with the keyboard or a game controller. Reach the checkered flag and you get your time and how many times you died.",
    ),
    feature(
      "/about/browse.png",
      "The Browse page showing published levels ranked by how many times they were played",
      "Share it with one link",
      "Publish a level and it shows up in Browse for everyone. The most played levels rise to the top.",
    ),
  );

  const steps = el(
    "section",
    { class: "steps page-width", "aria-labelledby": "steps-heading" },
    el("h2", { id: "steps-heading", text: "How it works" }),
    el(
      "ol",
      { class: "step-list" },
      el("li", {}, el("h3", { text: "Make an account" }), el("p", { text: "A username and password is all it takes. You can play without one." })),
      el("li", {}, el("h3", { text: "Build and test" }), el("p", { text: "Lay out your level in the editor and save it as you go." })),
      el("li", {}, el("h3", { text: "Publish and share" }), el("p", { text: "Publishing gives you a link anyone can open to play your level." })),
    ),
  );

  const closing = el(
    "section",
    { class: "closing" },
    el(
      "div",
      { class: "page-width closing-inner" },
      el("h2", { text: "Ready to build your first level?" }),
      el(
        "div",
        { class: "hero-actions" },
        el("a", { class: "button button-large", href: ctx.session ? "#editor" : "#signup", text: ctx.session ? "Build a level" : "Create an account" }),
        el("a", { class: "button button-large button-quiet", href: "#browse", text: "Browse levels" }),
      ),
    ),
    el("div", { class: "ground-strip" }),
  );

  root.append(hero, features, steps, closing);
}
