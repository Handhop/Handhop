"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth";
import { plainError } from "@/lib/errors";

export type ActionResult = { ok?: string; error?: string } | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Every action checks the Admin again, so a stray request from a signed-out or non-Admin person does nothing. */
export async function approveSpecialist(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That Specialist was not found." };
  const { error } = await supabase.rpc("approve_specialist", { p_specialist_id: id });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/approvals");
  return { ok: "Approved." };
}

export async function rejectSpecialist(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!UUID.test(id)) return { error: "That Specialist was not found." };
  if (reason.length < 3) return { error: "Write a short reason. The Specialist will see it." };
  const { error } = await supabase.rpc("reject_specialist", { p_specialist_id: id, p_reason: reason });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/approvals");
  return { ok: "Rejected." };
}

export async function saveSetting(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const key = String(form.get("key") ?? "");
  const kind = String(form.get("kind") ?? "");
  const raw = String(form.get("value") ?? "").trim();

  let value: boolean | number | string;
  if (kind === "on_off") {
    value = raw === "on";
  } else if (kind === "text") {
    if (raw.length < 3) return { error: "Write at least 3 letters." };
    value = raw.slice(0, 300);
  } else {
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return { error: "Enter a number." };
    // The fee is typed in pesos; the database keeps whole centavos.
    value = kind === "pesos" ? Math.round(Number(raw) * 100) : Number(raw);
    if (!Number.isInteger(value)) return { error: "Enter a whole number." };
  }

  const { error } = await supabase.rpc("admin_set_setting", { p_key: key, p_value: value });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/settings");
  return { ok: "Saved." };
}

export async function saveCategory(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const style = String(form.get("pricing_style") ?? "quote");
  const active = form.get("is_active") === "on";
  if (name.length < 2) return { error: "Write a name for the category." };
  if (id && !UUID.test(id)) return { error: "That category was not found." };
  const { error } = await supabase.rpc("admin_upsert_category", {
    p_id: id || null,
    p_name: name,
    p_pricing_style: style,
    p_is_active: active,
  });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/categories");
  return { ok: "Saved." };
}

export async function saveArea(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That area was not found." };
  const { error } = await supabase.rpc("admin_set_area_open", {
    p_area_id: id,
    p_is_open: form.get("is_open") === "on",
  });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/categories");
  return { ok: "Saved." };
}

export async function banPerson(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!UUID.test(id)) return { error: "That person was not found." };
  if (reason.length < 3) return { error: "Write a short reason for the ban." };
  const { error } = await supabase.rpc("admin_ban_user", { p_profile_id: id, p_reason: reason });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/people");
  return { ok: "Banned." };
}

export async function confirmTopup(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That top-up was not found." };
  const { error } = await supabase.rpc("admin_confirm_topup", { p_id: id });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/wallets");
  return { ok: "Confirmed. The money is in the wallet." };
}

export async function rejectTopup(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const reason = String(form.get("reason") ?? "").trim();
  if (!UUID.test(id)) return { error: "That top-up was not found." };
  if (reason.length < 3) return { error: "Write a short reason. The Specialist will see it." };
  const { error } = await supabase.rpc("admin_reject_topup", { p_id: id, p_reason: reason });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/wallets");
  return { ok: "Rejected." };
}

export async function fixWallet(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  const note = String(form.get("note") ?? "").trim();
  const raw = String(form.get("amount") ?? "").trim();
  const direction = String(form.get("direction") ?? "add");
  if (!UUID.test(id)) return { error: "That Specialist was not found." };
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return { error: "Enter an amount in pesos, like 150 or 99.50." };
  if (note.length < 3) return { error: "Write a short note. It is kept in the log." };
  const centavos = Math.round(Number(raw) * 100) * (direction === "take" ? -1 : 1);
  const { error } = await supabase.rpc("admin_fix_wallet", {
    p_specialist: id, p_amount_centavos: centavos, p_note: note,
  });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/wallets");
  return { ok: "Wallet fixed." };
}

export async function resolveProblem(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) return { error: "That problem was not found." };
  const { error } = await supabase.rpc("admin_resolve_payment_problem", { p_id: id });
  if (error) return { error: plainError(error.message) };
  revalidatePath("/admin/wallets");
  return { ok: "Marked as handled." };
}
