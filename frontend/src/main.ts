import { parseRoute, type Route } from "./router";
import { clearSession, loadSession } from "./sharing";
import { TUTORIAL_LEVEL, TUTORIAL_NAME, TUTORIAL_STEPS } from "./tutorialLevel";
import { renderHeader } from "./ui/header";
import { installTileCss } from "./ui/tileArt";
import { aboutView } from "./views/about";
import { authView } from "./views/auth";
import { browseView } from "./views/browse";
import { editorView } from "./views/editor";
import { homeView } from "./views/home";
import { playView } from "./views/play";
import type { Cleanup, ViewContext } from "./views/types";

/**
 * Single-page app: the hash picks the page (see router.ts). Changing pages
 * clears the old one (stopping its game) and draws the new one, with no
 * full page reload.
 */
const header = document.getElementById("site-header")!;
const app = document.getElementById("app")!;
let cleanup: Cleanup | void;

function navigate(hash: string): void {
  if (window.location.hash === hash) render();
  else window.location.hash = hash;
}

function logOut(): void {
  clearSession();
  navigate("#/");
}

/** Where a route really goes, given whether someone is logged in. */
function resolve(route: Route, loggedIn: boolean): Route | string {
  if (route.view === "start") return loggedIn ? { view: "home" } : { view: "about" };
  if (route.view === "home" && !loggedIn) return "#login";
  if (route.view === "auth" && loggedIn) return "#home";
  return route;
}

function render(): void {
  cleanup?.();
  cleanup = undefined;

  const session = loadSession();
  const route = resolve(parseRoute(window.location.hash), session !== null);
  if (typeof route === "string") {
    window.location.replace(route);
    return;
  }

  renderHeader(header, route, session, logOut);
  app.replaceChildren();
  // The tutorial is a play page, so it shares the play page's layout.
  app.className = route.view === "tutorial" ? "view-play view-tutorial" : `view-${route.view}`;
  window.scrollTo(0, 0);

  const ctx: ViewContext = { session, navigate };
  switch (route.view) {
    case "about":
      aboutView(app, ctx);
      document.title = "LevelForge: build and share platformer levels";
      break;
    case "home":
      cleanup = homeView(app, ctx);
      document.title = "Home | LevelForge";
      break;
    case "browse":
      cleanup = browseView(app, ctx);
      document.title = "Browse levels | LevelForge";
      break;
    case "play":
      cleanup = playView(app, ctx, route.slug);
      document.title = "Play | LevelForge";
      break;
    case "tutorial":
      cleanup = playView(app, ctx, null, { level: TUTORIAL_LEVEL, name: TUTORIAL_NAME, steps: TUTORIAL_STEPS });
      document.title = "Tutorial | LevelForge";
      break;
    case "editor":
      cleanup = editorView(app, ctx, route.slug);
      document.title = "Level editor | LevelForge";
      break;
    case "auth":
      authView(app, ctx, route.mode);
      document.title = `${route.mode === "signup" ? "Sign up" : "Log in"} | LevelForge`;
      break;
  }
}

installTileCss();
document.querySelector(".skip-link")?.addEventListener("click", (event) => {
  // A real #app link would count as a page change, so move focus by hand.
  event.preventDefault();
  app.focus();
});
window.addEventListener("hashchange", render);
render();
