"use client";

import { useActionState, useState } from "react";

import { fixWallet, type ActionResult } from "@/lib/actions";

export function FixWalletForm({ id, name }: { id: string; name: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(fixWallet, null);
  const [open, setOpen] = useState(false);

  if (!open) return <button type="button" className="ghost" onClick={() => setOpen(true)}>Fix wallet…</button>;

  return (
    <form action={action} className="row" aria-label={`Fix the wallet of ${name}`}>
      <input type="hidden" name="id" value={id} />
      <label>
        Do
        <select name="direction" defaultValue="add">
          <option value="add">Add money</option>
          <option value="take">Take money out</option>
        </select>
      </label>
      <label>
        Amount (pesos)
        <input name="amount" inputMode="decimal" required />
      </label>
      <label>
        Note (kept in the log)
        <input name="note" maxLength={300} required />
      </label>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save fix"}</button>
      <button type="button" className="ghost" onClick={() => setOpen(false)}>Close</button>
      {state?.error ? <span role="alert" className="err" style={{ flexBasis: "100%" }}>{state.error}</span> : null}
      {state?.ok ? <span role="status" className="ok" style={{ flexBasis: "100%" }}>{state.ok}</span> : null}
    </form>
  );
}
