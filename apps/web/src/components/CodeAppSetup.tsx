"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { createClient } from "@/lib/supabase/browser";

type Started = { factorId: string; qr: string; secret: string };

export function CodeAppSetup() {
  const router = useRouter();
  const [started, setStarted] = useState<Started | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const supabase = createClient();
    // Remove half-finished attempts so the list stays clean.
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const factor of existing?.all ?? []) {
      if (factor.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Handhop Admin",
    });
    setBusy(false);
    if (enrollError || !data) {
      setError("We could not start the setup. Please try again.");
      return;
    }
    setStarted({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function finish(event: FormEvent) {
    event.preventDefault();
    if (!started) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
      factorId: started.factorId,
      code,
    });
    setBusy(false);
    if (verifyError) {
      setError("That code is not right. Check your app and try again.");
      return;
    }
    router.replace("/admin/approvals");
  }

  if (!started) {
    return (
      <>
        <p>You need a code app, like Google Authenticator, on your phone.</p>
        {error ? <p role="alert" style={{ color: "var(--danger)" }}>{error}</p> : null}
        <button type="button" onClick={start} disabled={busy}>
          {busy ? "Starting…" : "Start setup"}
        </button>
      </>
    );
  }

  return (
    <form onSubmit={finish} style={{ display: "contents" }}>
      <p>1. Scan this picture with your code app.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={started.qr} alt="Picture to scan with your code app" width={200} height={200} />
      <p>Cannot scan? Type this key into the app: <strong>{started.secret}</strong></p>
      <label>
        2. Type the 6 numbers the app shows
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
        {busy ? "Checking…" : "Finish setup"}
      </button>
    </form>
  );
}
