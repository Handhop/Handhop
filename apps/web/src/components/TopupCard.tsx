"use client";

import { useActionState, useState } from "react";

import { confirmTopup, rejectTopup, type ActionResult } from "@/lib/actions";

export type Topup = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  amountText: string;
  reference_number: string | null;
  created_at: string;
  proofUrl: string | null;
};

export function TopupCard({ item }: { item: Topup }) {
  const [okState, confirm, confirming] = useActionState<ActionResult, FormData>(confirmTopup, null);
  const [noState, reject, rejecting] = useActionState<ActionResult, FormData>(rejectTopup, null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const state = noState ?? okState;

  return (
    <section className="card" aria-label={`Top-up from ${item.full_name || "a Specialist"}`}>
      <strong>{item.amountText}</strong> from {item.full_name || "No name"}
      <p>
        Reference <strong>{item.reference_number ?? "none"}</strong> · {item.phone ?? "No phone"} ·{" "}
        {item.email ?? "No email"} · sent{" "}
        {new Date(item.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {item.proofUrl ? <img src={item.proofUrl} alt="Screenshot of the payment" style={{ maxWidth: "20rem", width: "100%" }} /> : <p className="muted">No screenshot was sent.</p>}

      {state?.error ? <p role="alert" className="err">{state.error}</p> : null}
      {state?.ok ? <p role="status" className="ok">{state.ok}</p> : null}

      {rejectOpen ? (
        <form action={reject} className="row">
          <input type="hidden" name="id" value={item.id} />
          <label>
            Reason (the Specialist will see this)
            <input name="reason" maxLength={300} required />
          </label>
          <button type="submit" className="danger" disabled={rejecting}>{rejecting ? "Rejecting…" : "Reject"}</button>
          <button type="button" className="ghost" onClick={() => setRejectOpen(false)}>Cancel</button>
        </form>
      ) : (
        <div className="row">
          <form action={confirm}>
            <input type="hidden" name="id" value={item.id} />
            <button type="submit" disabled={confirming}>{confirming ? "Confirming…" : "Confirm: I see the payment"}</button>
          </form>
          <button type="button" className="ghost" onClick={() => setRejectOpen(true)}>Reject…</button>
        </div>
      )}
    </section>
  );
}
