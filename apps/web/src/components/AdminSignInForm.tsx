"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { createClient } from "@/lib/supabase/browser";

type Step = "password" | "code";

export function AdminSignInForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) {
      setBusy(false);
      setError("That email or password is not right.");
      return;
    }
    const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    setBusy(false);
    if (level?.currentLevel === "aal2") {
      router.replace("/admin/approvals");
    } else if (level?.nextLevel === "aal2") {
      setStep("code");
    } else {
      router.replace("/admin/security");
    }
  }

  async function checkCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp?.[0];
    if (!factor) {
      setBusy(false);
      setError("No code app is set up for this account.");
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId: factor.id,
      code,
    });
    setBusy(false);
    if (verifyError) {
      setError("That code is not right. Check your app and try again.");
      return;
    }
    router.replace("/admin/approvals");
  }

  if (step === "code") {
    return (
      <form onSubmit={checkCode} style={{ display: "contents" }}>
        <p>Open your code app and type the 6 numbers.</p>
        <label>
          6-digit code
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
        </label>
        {error ? <p role="alert" style={{ color: "var(--danger)" }}>{error}</p> : null}
        <button type="submit" disabled={code.length !== 6 || busy}>
          {busy ? "Checking…" : "Check code"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={signIn} style={{ display: "contents" }}>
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
      {error ? <p role="alert" style={{ color: "var(--danger)" }}>{error}</p> : null}
      <button type="submit" disabled={!email || !password || busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
