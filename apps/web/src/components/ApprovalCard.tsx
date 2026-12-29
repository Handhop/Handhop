"use client";

import { useActionState, useState } from "react";

import { approveSpecialist, rejectSpecialist, type ActionResult } from "@/lib/actions";

export type Pending = {
  profile_id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  area: string | null;
  signed_up_at: string;
  idUrl: string | null;
  selfieUrl: string | null;
};

export function ApprovalCard({ item }: { item: Pending }) {
  const [approveState, approve, approving] = useActionState<ActionResult, FormData>(approveSpecialist, null);
  const [rejectState, reject, rejecting] = useActionState<ActionResult, FormData>(rejectSpecialist, null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const state = rejectState ?? approveState;

  return (
    <section className="card" aria-label={item.full_name || "Specialist"}>
      <div>
        <strong>{item.full_name || "No name given"}</strong>
        <p>
          {item.email ?? "No email"} · {item.phone ?? "No phone"} · {item.area ?? "No area"} · signed up{" "}
          {new Date(item.signed_up_at).toLocaleDateString("en-PH", { dateStyle: "medium" })}
        </p>
      </div>
      {/* Plain img on purpose: these are private, short-lived links that should not pass through an image cache. */}
      {/* eslint-disable @next/next/no-img-element */}
      <div className="photos">
        {item.idUrl ? <img src={item.idUrl} alt="Photo of the ID" /> : <p className="err">The ID photo is missing.</p>}
        {item.selfieUrl ? <img src={item.selfieUrl} alt="Selfie holding the ID" /> : <p className="err">The selfie is missing.</p>}
      </div>
      {/* eslint-enable @next/next/no-img-element */}

      {state?.error ? <p role="alert" className="err">{state.error}</p> : null}
      {state?.ok ? <p role="status" className="ok">{state.ok}</p> : null}

      {rejectOpen ? (
        <form action={reject} className="row">
          <input type="hidden" name="id" value={item.profile_id} />
          <label>
            Reason (the Specialist will see this)
            <input name="reason" maxLength={300} required />
          </label>
          <button type="submit" className="danger" disabled={rejecting}>{rejecting ? "Rejecting…" : "Reject"}</button>
          <button type="button" className="ghost" onClick={() => setRejectOpen(false)}>Cancel</button>
        </form>
      ) : (
        <div className="row">
          <form action={approve}>
            <input type="hidden" name="id" value={item.profile_id} />
            <button type="submit" disabled={approving}>{approving ? "Approving…" : "Approve"}</button>
          </form>
          <button type="button" className="ghost" onClick={() => setRejectOpen(true)}>Reject…</button>
        </div>
      )}
    </section>
  );
}
