import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { AdminSignInForm } from "@/components/AdminSignInForm";

afterEach(cleanup);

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
});
