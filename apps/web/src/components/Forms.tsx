"use client";

import { useActionState } from "react";

import { saveArea, saveCategory, saveSetting, type ActionResult } from "@/lib/actions";

function Result({ state }: { state: ActionResult }) {
  if (state?.error) return <span role="alert" className="err">{state.error}</span>;
  if (state?.ok) return <span role="status" className="ok">{state.ok}</span>;
  return null;
}

export function SettingForm(props: {
  settingKey: string;
  kind: "pesos" | "number" | "on_off" | "text";
  label: string;
  hint: string;
  unit?: string;
  current: string;
}) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveSetting, null);
  return (
    <form action={action} className="row">
      <input type="hidden" name="key" value={props.settingKey} />
      <input type="hidden" name="kind" value={props.kind} />
      {props.kind === "on_off" ? (
        <label>
          {props.label}
          <select name="value" defaultValue={props.current}>
            <option value="on">On</option>
            <option value="off">Off</option>
          </select>
        </label>
      ) : props.kind === "text" ? (
        <label style={{ flex: "1 1 24rem" }}>
          {props.label}
          <input name="value" defaultValue={props.current} required minLength={3} maxLength={300} />
        </label>
      ) : (
        <label>
          {props.label}{props.unit ? ` (${props.unit})` : ""}
          <input name="value" inputMode="decimal" defaultValue={props.current} required />
        </label>
      )}
      <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <Result state={state} />
      {props.hint ? <span className="muted" style={{ flexBasis: "100%" }}>{props.hint}</span> : null}
    </form>
  );
}

export function CategoryForm(props: {
  id?: string;
  name?: string;
  style?: string;
  active?: boolean;
}) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveCategory, null);
  return (
    <form action={action} className="row">
      <input type="hidden" name="id" value={props.id ?? ""} />
      <label>
        Name
        <input name="name" defaultValue={props.name ?? ""} required maxLength={60} />
      </label>
      <label>
        How it is priced
        <select name="pricing_style" defaultValue={props.style ?? "quote"}>
          <option value="quote">Specialist sends a quote</option>
          <option value="day_rate">Day rate</option>
        </select>
      </label>
      <label style={{ flex: "0 0 auto", flexDirection: "row", alignItems: "center", gap: "0.5rem" }}>
        <input type="checkbox" name="is_active" defaultChecked={props.active ?? true} style={{ minHeight: 0 }} />
        Shown to Clients
      </label>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : props.id ? "Save" : "Add category"}</button>
      <Result state={state} />
    </form>
  );
}

export function AreaForm(props: { id: string; name: string; open: boolean }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveArea, null);
  return (
    <form action={action} className="row">
      <input type="hidden" name="id" value={props.id} />
      <strong style={{ flex: 1, minWidth: "12rem" }}>{props.name}</strong>
      <label style={{ flex: "0 0 auto", flexDirection: "row", alignItems: "center", gap: "0.5rem" }}>
        <input type="checkbox" name="is_open" defaultChecked={props.open} style={{ minHeight: 0 }} />
        Open for sign-ups and bookings
      </label>
      <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <Result state={state} />
    </form>
  );
}
