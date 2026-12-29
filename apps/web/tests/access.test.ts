import { describe, expect, it } from "vitest";

import { decideAccess, type AccessFacts } from "@/lib/access";
import { plainError } from "@/lib/errors";

const admin: AccessFacts = { signedIn: true, role: "admin", accountActive: true, level: "aal2", hasCodeApp: true };

describe("who may open the Admin pages", () => {
  it("lets an active Admin who typed the code in", () => {
    expect(decideAccess(admin)).toBe("ok");
  });
  it("sends a signed-out visitor to sign in", () => {
    expect(decideAccess({ ...admin, signedIn: false, role: null })).toBe("sign_in");
  });
  it("refuses a Client or a Specialist", () => {
    expect(decideAccess({ ...admin, role: "client" })).toBe("not_allowed");
    expect(decideAccess({ ...admin, role: "specialist" })).toBe("not_allowed");
  });
  it("refuses an Admin whose account is blocked or banned", () => {
    expect(decideAccess({ ...admin, accountActive: false })).toBe("not_allowed");
  });
  it("asks for the code when the Admin has a code app but has not typed the code", () => {
    expect(decideAccess({ ...admin, level: "aal1" })).toBe("enter_code");
  });
  it("sends an Admin with no code app to set one up", () => {
    expect(decideAccess({ ...admin, level: "aal1", hasCodeApp: false })).toBe("set_up_code");
  });
  it("never lets a password alone through", () => {
    expect(decideAccess({ ...admin, level: null })).not.toBe("ok");
  });
});

describe("plain error sentences", () => {
  it("drops the code and keeps the sentence", () => {
    expect(plainError("out_of_range: Enter a number from 1 to 10.")).toBe("Enter a number from 1 to 10.");
  });
  it("hides anything that is not in our format", () => {
    expect(plainError('relation "x" does not exist')).toBe("Something went wrong. Please try again.");
    expect(plainError(undefined)).toBe("Something went wrong. Please try again.");
  });
});
