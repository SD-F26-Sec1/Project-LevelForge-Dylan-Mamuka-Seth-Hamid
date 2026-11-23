/**
 * Sign-up rules, shared by the sign-up form and its tests. The backend checks
 * the same rules (AuthenticationService), so the API can't be used to skip them.
 */

export const USERNAME_RULE = "3 to 32 characters: letters, numbers, _ or -";
export const MIN_PASSWORD_LENGTH = 6;
/** BCrypt only uses the first 72 bytes of a password. */
export const MAX_PASSWORD_BYTES = 72;

const USERNAME_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

/** Why this username and password can't be used to sign up, or null if they can. */
export function signupProblem(username: string, password: string): string | null {
  if (!USERNAME_PATTERN.test(username)) {
    return `Usernames need ${USERNAME_RULE}.`;
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Passwords need at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return "That password is too long. Use 72 characters or fewer.";
  }
  return null;
}
