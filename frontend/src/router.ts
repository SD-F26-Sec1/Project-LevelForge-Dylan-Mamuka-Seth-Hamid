/**
 * Hash routes for the site. Kept free of DOM code so it can be unit tested.
 *
 *   #/ (or nothing)    start: About when logged out, Home when logged in
 *   #about             About page
 *   #home              Home dashboard (login required)
 *   #browse            Published levels (#gallery still works for old links)
 *   #play, #play/slug  Play the sample level, or a specific level (share links)
 *   #tutorial          The built-in tutorial level (the "Start here" link)
 *   #editor            Editor with a new level
 *   #editor/slug       Editor with a saved level
 *   #login, #signup    Log in or create an account
 */
export type Route =
  | { view: "start" }
  | { view: "about" }
  | { view: "home" }
  | { view: "browse" }
  | { view: "play"; slug: string | null }
  | { view: "tutorial" }
  | { view: "editor"; slug: string | null }
  | { view: "auth"; mode: "login" | "signup" };

function decode(raw: string): string | null {
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, "");
  const [name, ...rest] = path.split("/");
  const slug = decode(rest.join("/"));

  switch (name) {
    case "about":
      return { view: "about" };
    case "home":
      return { view: "home" };
    case "browse":
    case "gallery":
      return { view: "browse" };
    case "play":
      return { view: "play", slug };
    case "tutorial":
      return { view: "tutorial" };
    case "editor":
      return { view: "editor", slug };
    case "login":
      return { view: "auth", mode: "login" };
    case "signup":
      return { view: "auth", mode: "signup" };
    default:
      return { view: "start" };
  }
}

export function editHash(slug: string): string {
  return `#editor/${encodeURIComponent(slug)}`;
}
