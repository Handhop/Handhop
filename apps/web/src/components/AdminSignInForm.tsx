"use client";

import { useState } from "react";

// Shell only. Real sign-in for Admins is built in module 03 (Admin dashboard).
export function AdminSignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      aria-label="Admin sign in"
      style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
    >
      <label>
        Email
        <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label>
        Password
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button type="submit" disabled={email.length === 0 || password.length === 0}>
        Sign in
      </button>
    </form>
  );
}
