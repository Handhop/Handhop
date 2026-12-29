import type { Metadata } from "next";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Progress | Handhop Admin" };

type Totals = { builtDone: number; builtTotal: number; testedDone: number; testedTotal: number; modulesVerified: number; modulesTotal: number };
type Mod = { id: string; name: string; status: string; summary: string };

async function loadProgress(): Promise<{ generated: string; totals: Totals; modules: Mod[] } | null> {
  try {
    const file = path.join(process.cwd(), "..", "..", "docs", "modules", "progress.json");
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return null; // The file is not there when the website is deployed on its own.
  }
}

export default async function Progress() {
  await requireAdmin();
  const data = await loadProgress();
  if (!data) return <><h1>Progress</h1><p className="card">The progress report is not available here.</p></>;
  const { totals: t } = data;
  return (
    <>
      <h1>Build progress</h1>
      <p className="muted">Updated {data.generated}.</p>
      <div className="row">
        <div className="card"><strong>{t.builtDone} of {t.builtTotal}</strong> parts built</div>
        <div className="card"><strong>{t.testedDone} of {t.testedTotal}</strong> parts tested</div>
        <div className="card"><strong>{t.modulesVerified} of {t.modulesTotal}</strong> modules checked by hand</div>
      </div>
      <table>
        <thead><tr><th>#</th><th>Module</th><th>Status</th></tr></thead>
        <tbody>
          {data.modules.map((m) => <tr key={m.id}><td>{m.id}</td><td><strong>{m.name}</strong><br /><span className="muted">{m.summary}</span></td><td>{m.status}</td></tr>)}
        </tbody>
      </table>
    </>
  );
}
