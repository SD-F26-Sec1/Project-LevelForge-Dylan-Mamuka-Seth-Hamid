import type { Route } from "../router";
import type { Session } from "../sharing";
import { el } from "./dom";
import { pixelWordmark } from "./pixelText";

/** The site header. Rebuilt on every page change so it always matches the login. */
export function renderHeader(
  header: HTMLElement,
  route: Route,
  session: Session | null,
  onLogOut: () => void,
): void {
  const link = (href: string, text: string, active: boolean) =>
    el("a", { href, text, class: active ? "nav-link active" : "nav-link", "aria-current": active ? "page" : undefined });

  const nav = el(
    "nav",
    { class: "site-nav", "aria-label": "Main" },
    session && link("#home", "Home", route.view === "home"),
    link("#browse", "Browse", route.view === "browse"),
    link("#editor", "Create", route.view === "editor"),
    !session && link("#about", "About", route.view === "about"),
  );

  const account = el("div", { class: "site-account" });
  if (session) {
    const logOut = el("button", { type: "button", class: "button button-quiet button-small", text: "Log out" });
    logOut.addEventListener("click", onLogOut);
    account.append(el("span", { class: "signed-in-as", text: session.username }), logOut);
  } else {
    account.append(
      el("a", { href: "#login", class: "nav-link", text: "Log in" }),
      el("a", { href: "#signup", class: "button button-small", text: "Sign up" }),
    );
  }

  const home = el("a", { href: "#/", class: "site-logo", "aria-label": "LevelForge home" });
  home.append(pixelWordmark("LEVELFORGE", "LevelForge"));

  header.replaceChildren(el("div", { class: "site-header-inner" }, home, nav, account));
}
