import { redirect } from "next/navigation";
import { cache } from "react";

import { decideAccess, type Access } from "@/lib/access";
import { createClient } from "@/lib/supabase/server";

type Facts = { access: Access; userId: string | null; name: string };

async function readFacts(): Promise<Facts> {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { access: "sign_in", userId: null, name: "" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, account_state, full_name, email")
    .eq("id", user.id)
    .maybeSingle();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

  const access = decideAccess({
    signedIn: true,
    role: profile?.role ?? null,
    accountActive: profile?.account_state === "active",
    level: aal?.currentLevel ?? null,
    hasCodeApp: aal?.nextLevel === "aal2",
  });
  return { access, userId: user.id, name: profile?.full_name || profile?.email || "Admin" };
}

const getFacts = cache(readFacts);

/** Every Admin page and every Admin action starts with this. A visitor is sent away; only an Admin gets through. */
export async function requireAdmin() {
  const facts = await getFacts();
  switch (facts.access) {
    case "sign_in":
      redirect("/admin");
    case "not_allowed":
      redirect("/admin?problem=not_allowed");
    case "enter_code":
      redirect("/admin");
    case "set_up_code":
      redirect("/admin/security");
  }
  return { supabase: await createClient(), userId: facts.userId as string, name: facts.name };
}

/** For the "set up the code app" page: signed in as an Admin, code not typed yet. */
export async function requireAdminSettingUp() {
  const facts = await getFacts();
  if (facts.access === "ok") redirect("/admin/approvals");
  if (facts.access === "sign_in") redirect("/admin");
  if (facts.access === "not_allowed") redirect("/admin?problem=not_allowed");
  if (facts.access === "enter_code") redirect("/admin");
  return { supabase: await createClient() };
}
