"use client";

import { useActionState } from "react";

import { resolveProblem, type ActionResult } from "@/lib/actions";

const WHY: Record<string, string> = {
  amount_mismatch: "The paid amount is different from the top-up.",
  not_found: "We can't find the top-up this payment belongs to.",
  bad_payment: "The payment details were incomplete.",
};

export function ProblemCard({ item }: { item: { id: string; payment_id: string | null; kind: string; created_at: string } }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(resolveProblem, null);
  return (
    <form action={action} className="card row" aria-label="Payment that needs a look">
      <input type="hidden" name="id" value={item.id} />
      <span>
        <strong>{WHY[item.kind] ?? "Something went wrong."}</strong>
        <br />
        Payment {item.payment_id ?? "(unknown)"} · {new Date(item.created_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
      </span>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : "Mark as handled"}</button>
      {state?.error ? <span role="alert" className="err">{state.error}</span> : null}
      {state?.ok ? <span role="status" className="ok">{state.ok}</span> : null}
    </form>
  );
}
