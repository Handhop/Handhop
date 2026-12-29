"use client";

import { useActionState, useState } from "react";

import { banPerson, type ActionResult } from "@/lib/actions";

export function BanForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(banPerson, null);
  const [open, setOpen] = useState(false);

  if (state?.ok) return <span role="status" className="ok">{state.ok}</span>;
  if (!open) return <button type="button" className="ghost" onClick={() => setOpen(true)}>Ban…</button>;

  return (
    <form action={action} className="row" aria-label={`Ban ${name}`}>
      <input type="hidden" name="id" value={id} />
      <label>
        Reason (kept in the log)
        <input name="reason" maxLength={300} required />
      </label>
      <button type="submit" className="danger" disabled={pending}>{pending ? "Banning…" : "Ban for good"}</button>
      <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
      {state?.error ? <span role="alert" className="err" style={{ flexBasis: "100%" }}>{state.error}</span> : null}
    </form>
  );
}
