import type { Metadata } from "next";

import { SettingForm } from "@/components/Forms";
import { requireAdmin } from "@/lib/auth";
import { SETTING_GROUPS } from "@/lib/settings-info";

export const metadata: Metadata = { title: "Settings | Handhop Admin" };

export default async function Settings() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("settings").select("key, value");
  const values = new Map((data ?? []).map((r) => [r.key as string, r.value as unknown]));

  function show(kind: string, v: unknown): string {
    if (kind === "on_off") return v === false ? "off" : "on";
    if (kind === "text") return typeof v === "string" ? v : "";
    if (typeof v !== "number") return "";
    return kind === "pesos" ? String(v / 100) : String(v);
  }

  return (
    <>
      <h1>Settings</h1>
      <p>Changes start right away and are written to the log.</p>
      {SETTING_GROUPS.map((group) => (
        <section key={group.title} className="card">
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{group.title}</h2>
          {group.items.map((item) => (
            <SettingForm
              key={item.key}
              settingKey={item.key}
              kind={item.kind}
              label={item.label}
              hint={item.hint}
              unit={item.unit}
              current={show(item.kind, values.get(item.key))}
            />
          ))}
        </section>
      ))}
    </>
  );
}
