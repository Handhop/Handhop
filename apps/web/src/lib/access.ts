// Who may open the Admin pages? Pure rules, so they are easy to test.
// Only an active Admin who has also typed the 6-digit code may see anything.

export type AccessFacts = {
  signedIn: boolean;
  role: string | null;
  accountActive: boolean;
  /** "aal2" means the 6-digit code was typed in this session. */
  level: string | null;
  /** The Admin has already set up the code app. */
  hasCodeApp: boolean;
};

export type Access = "ok" | "sign_in" | "not_allowed" | "enter_code" | "set_up_code";

export function decideAccess(facts: AccessFacts): Access {
  if (!facts.signedIn) return "sign_in";
  if (facts.role !== "admin" || !facts.accountActive) return "not_allowed";
  if (facts.level === "aal2") return "ok";
  return facts.hasCodeApp ? "enter_code" : "set_up_code";
}
