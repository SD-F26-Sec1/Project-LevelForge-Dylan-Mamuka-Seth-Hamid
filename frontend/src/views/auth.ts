import { MIN_PASSWORD_LENGTH, USERNAME_RULE, signupProblem } from "../accountRules";
import { logIn, register } from "../api";
import { el } from "../ui/dom";
import type { ViewContext } from "./types";

/** Log in and sign up share one page; the mode only changes the wording and the extra register step. */
export function authView(root: HTMLElement, ctx: ViewContext, mode: "login" | "signup"): void {
  const signup = mode === "signup";
  const username = el("input", { id: "auth-username", name: "username", type: "text", autocomplete: "username", required: true, maxlength: "64" });
  const password = el("input", {
    id: "auth-password",
    name: "password",
    type: "password",
    autocomplete: signup ? "new-password" : "current-password",
    required: true,
  });
  const submit = el("button", { type: "submit", class: "button button-large", text: signup ? "Create account" : "Log in" });
  const error = el("p", { class: "form-error", role: "alert" });

  const form = el(
    "form",
    { class: "auth-form", novalidate: true },
    el("label", { for: "auth-username", text: "Username" }),
    username,
    el("label", { for: "auth-password", text: "Password" }),
    password,
    signup &&
      el("p", {
        class: "form-hint",
        text: `Username: ${USERNAME_RULE}. Password: at least ${MIN_PASSWORD_LENGTH} characters.`,
      }),
    error,
    submit,
  );

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = username.value.trim();
    if (!name || !password.value) {
      error.textContent = "Enter a username and a password.";
      return;
    }
    const problem = signup ? signupProblem(name, password.value) : null;
    if (problem) {
      error.textContent = problem;
      return;
    }
    submit.disabled = true;
    error.textContent = "";
    try {
      if (signup) await register(name, password.value);
      await logIn(name, password.value);
      ctx.navigate("#home");
    } catch (failure) {
      error.textContent = failure instanceof Error ? failure.message : "Something went wrong. Try again.";
      submit.disabled = false;
    }
  });

  root.append(
    el(
      "div",
      { class: "auth-page" },
      el(
        "div",
        { class: "auth-card" },
        el("h1", { text: signup ? "Create your account" : "Log in" }),
        el("p", { class: "lede", text: signup ? "You need an account to publish and share levels, and to keep your levels in one place." : "Welcome back. Your levels are waiting." }),
        form,
        el(
          "p",
          { class: "auth-switch" },
          signup ? "Already have an account? " : "New to LevelForge? ",
          el("a", { href: signup ? "#login" : "#signup", text: signup ? "Log in" : "Create an account" }),
        ),
      ),
      el("div", { class: "ground-strip" }),
    ),
  );
  username.focus();
}
