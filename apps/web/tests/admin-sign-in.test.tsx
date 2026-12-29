import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const signInWithPassword = vi.fn();
const getLevel = vi.fn();
const replace = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/supabase/browser", () => ({
  createClient: () => ({ auth: { signInWithPassword, mfa: { getAuthenticatorAssuranceLevel: getLevel } } }),
}));

import { AdminSignInForm } from "@/components/AdminSignInForm";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function fill() {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.test" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("Admin sign in shell", () => {
  it("shows an email box, a password box and a Sign in button", () => {
    render(<AdminSignInForm />);
    expect(screen.getByLabelText("Email")).toBeTruthy();
    expect(screen.getByLabelText("Password")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
  });

  it("keeps the button off until both boxes are filled", () => {
    render(<AdminSignInForm />);
    const button = screen.getByRole("button", { name: "Sign in" }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.test" } });
    expect(button.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    expect(button.disabled).toBe(false);
  });

  it("says so in plain words when the password is wrong", async () => {
    signInWithPassword.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    render(<AdminSignInForm />);
    fill();
    expect((await screen.findByRole("alert")).textContent).toBe("That email or password is not right.");
    expect(replace).not.toHaveBeenCalled();
  });

  it("asks for the 6-digit code when the Admin has a code app", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getLevel.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal2" } });
    render(<AdminSignInForm />);
    fill();
    expect(await screen.findByLabelText("6-digit code")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends an Admin with no code app to set one up", async () => {
    signInWithPassword.mockResolvedValue({ error: null });
    getLevel.mockResolvedValue({ data: { currentLevel: "aal1", nextLevel: "aal1" } });
    render(<AdminSignInForm />);
    fill();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/security"));
  });
});
