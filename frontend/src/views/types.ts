import type { Session } from "../sharing";

export interface ViewContext {
  session: Session | null;
  /** Go to a hash route, for example "#home". */
  navigate(hash: string): void;
}

/** Called when the user leaves the page, to stop games and ignore late responses. */
export type Cleanup = () => void;
