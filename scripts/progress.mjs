// Reads the task checkboxes in specs/001-handhop-mvp/tasks.md and rebuilds
//   docs/modules/PROGRESS.md   (table you can read on GitHub)
//   docs/modules/progress.json (the numbers)
//   docs/modules/progress.html (a picture page: just double-click it)
// Run from the repo root:  node scripts/progress.mjs
// No packages needed.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const modulesDir = path.join(root, "docs", "modules");
const config = JSON.parse(fs.readFileSync(path.join(modulesDir, "modules.json"), "utf8"));
const tasksText = fs.readFileSync(path.join(root, "specs", "001-handhop-mvp", "tasks.md"), "utf8");

// 1. Read every task line.
const tasks = new Map();
for (const line of tasksText.split(/\r?\n/)) {
  const m = line.match(/^- \[( |x|X)\] T(\d+)\s+(.*)$/);
  if (!m) continue;
  const id = Number(m[2]);
  const body = m[3].replace(/^(\[[A-Za-z0-9]+\]\s*)+/, "").trim();
  tasks.set(id, {
    id,
    done: m[1] !== " ",
    text: body.replace(/\s+/g, " "),
    isTest: /^(pgTAP|Deno tests?|Jest tests?|Vitest)\b/.test(body),
    database: /supabase\//.test(line),
    mobile: /apps\/mobile/.test(line),
    web: /apps\/web/.test(line),
  });
}

// 2. Group tasks by module.
const claimed = new Set();
const modules = config.modules.map((mod) => {
  const ids = [];
  for (const entry of mod.tasks) {
    for (let i = entry[0]; i <= entry[1]; i++) if (tasks.has(i)) ids.push(i);
  }
  ids.forEach((i) => claimed.add(i));
  const list = ids.map((i) => tasks.get(i));
  const build = list.filter((t) => !t.isTest);
  const test = list.filter((t) => t.isTest);
  const count = (arr) => ({ done: arr.filter((t) => t.done).length, total: arr.length });
  const built = count(build);
  const tested = count(test);
  const verificationFile = `${mod.id}-${mod.slug}-verification.md`;
  const verified = fs.existsSync(path.join(modulesDir, "verifications", verificationFile));
  const pct = (c) => (c.total === 0 ? 0 : Math.round((c.done / c.total) * 100));
  let status = "Not started";
  if (built.done + tested.done > 0) status = "In progress";
  if (built.total > 0 && built.done === built.total) status = "Built, not tested";
  if (built.total > 0 && built.done === built.total && tested.total > 0 && tested.done === tested.total) status = "Built and tested";
  if (status === "Built and tested" && verified) status = "Verified";
  return {
    id: mod.id,
    slug: mod.slug,
    name: mod.name,
    summary: mod.summary,
    youCan: mod.youCan,
    needs: mod.needs,
    taskIds: ids,
    story: mod.story,
    frs: mod.frs,
    parts: {
      database: list.some((t) => t.database),
      mobile: list.some((t) => t.mobile),
      web: list.some((t) => t.web),
    },
    built: { ...built, pct: pct(built) },
    tested: { ...tested, pct: pct(tested) },
    verified,
    verificationFile,
    status,
  };
});

const unassigned = [...tasks.keys()].filter((i) => !claimed.has(i));
if (unassigned.length) console.warn("Tasks not in any module:", unassigned.join(", "));

// 3. Planning documents.
const planning = config.planning.map((p) => ({ ...p, done: fs.existsSync(path.join(root, p.file)) }));

// 4. Totals.
const sum = (key, field) => modules.reduce((a, m) => a + m[key][field], 0);
const totals = {
  planningDone: planning.filter((p) => p.done).length,
  planningTotal: planning.length,
  builtDone: sum("built", "done"),
  builtTotal: sum("built", "total"),
  testedDone: sum("tested", "done"),
  testedTotal: sum("tested", "total"),
  modulesVerified: modules.filter((m) => m.status === "Verified").length,
  modulesTotal: modules.length,
  tasksDone: [...tasks.values()].filter((t) => t.done).length,
  tasksTotal: tasks.size,
};
const pctOf = (a, b) => (b === 0 ? 0 : Math.round((a / b) * 100));
const data = { generated: new Date().toISOString().slice(0, 10), totals, planning, modules };

fs.writeFileSync(path.join(modulesDir, "progress.json"), JSON.stringify(data, null, 2) + "\n");

// 5. Markdown table.
const bar = (p) => `[${"#".repeat(Math.round(p / 10))}${".".repeat(10 - Math.round(p / 10))}] ${String(p).padStart(3)}%`;
const parts = (m) => [m.parts.database && "Database", m.parts.mobile && "Phone app", m.parts.web && "Website"].filter(Boolean).join(", ") || "-";
const md = [];
md.push("# Handhop: Build Progress");
md.push("");
md.push(`Updated ${data.generated}. This file is made by \`node scripts/progress.mjs\` from the checkboxes in \`specs/001-handhop-mvp/tasks.md\`. Do not edit it by hand. Open \`progress.html\` in this folder for the picture version.`);
md.push("");
md.push("| | Done | Total | |");
md.push("|---|---:|---:|---|");
md.push(`| Planning documents | ${totals.planningDone} | ${totals.planningTotal} | \`${bar(pctOf(totals.planningDone, totals.planningTotal))}\` |`);
md.push(`| Built (build tasks) | ${totals.builtDone} | ${totals.builtTotal} | \`${bar(pctOf(totals.builtDone, totals.builtTotal))}\` |`);
md.push(`| Tested (test tasks) | ${totals.testedDone} | ${totals.testedTotal} | \`${bar(pctOf(totals.testedDone, totals.testedTotal))}\` |`);
md.push(`| Modules verified | ${totals.modulesVerified} | ${totals.modulesTotal} | \`${bar(pctOf(totals.modulesVerified, totals.modulesTotal))}\` |`);
md.push("");
md.push("## Modules");
md.push("");
md.push("| ID | Module | Story | Where | Built | Tested | Status | Verification |");
md.push("|:---:|---|:---:|---|---|---|---|---|");
for (const m of modules) {
  const ver = m.verified ? `[report](./verifications/${m.verificationFile})` : "not written";
  md.push(`| **${m.id}** | ${m.name} | ${m.story} | ${parts(m)} | \`${bar(m.built.pct)}\` ${m.built.done}/${m.built.total} | \`${bar(m.tested.pct)}\` ${m.tested.done}/${m.tested.total} | ${m.status} | ${ver} |`);
}
md.push("");
md.push("## Planning documents");
md.push("");
md.push("| Document | Status |");
md.push("|---|---|");
for (const p of planning) md.push(`| ${p.name} (\`${p.file}\`) | ${p.done ? "Written" : "Missing"} |`);
md.push("");
md.push("---");
md.push("*Back to [Modules](./README.md)*");
md.push("");
fs.writeFileSync(path.join(modulesDir, "PROGRESS.md"), md.join("\n"));

// 5b. README.md (module matrix) and specs/NN-name.md (one page per module, live checklist).
const specLink = "../../specs/001-handhop-mvp";
const verLink = (m) => (m.verified ? `[Report](./verifications/${m.verificationFile})` : "Not written yet");
const rd = [];
rd.push("# Handhop: Modules and Progress");
rd.push("");
rd.push("This folder tracks what is **built**, what is **tested**, and what is **not done yet**, one module at a time, in build order: module 01 first, module 13 last. Same idea as the JAXIS StatLab modules folder.");
rd.push("");
rd.push("**This file and everything marked \"made by the script\" is rebuilt by `node scripts/progress.mjs`. Do not edit those by hand.**");
rd.push("");
rd.push(`Updated ${data.generated}: **${totals.builtDone}/${totals.builtTotal}** built, **${totals.testedDone}/${totals.testedTotal}** tested, **${totals.modulesVerified}/${totals.modulesTotal}** modules verified. Full table with bars: [PROGRESS.md](./PROGRESS.md).`);
rd.push("");
rd.push("## Module matrix");
rd.push("");
rd.push("| Module | Domain | Where | Specification | Built | Tested | Status | Verification |");
rd.push("|:---:|---|---|---|---|---|---|---|");
for (const m of modules) {
  rd.push(`| **${m.id}** | ${m.name} | ${parts(m)} | [${m.id}-${m.slug}.md](./specs/${m.id}-${m.slug}.md) | ${m.built.done}/${m.built.total} | ${m.tested.done}/${m.tested.total} | ${m.status} | ${verLink(m)} |`);
}
rd.push("");
rd.push("## How it works");
rd.push("");
rd.push("1. Pick the first module that is not finished. Open its spec page in `specs/`.");
rd.push("2. Build its tasks in order. Tests come first (project rule).");
rd.push("3. When a task is done and its tests pass, tick it in [`tasks.md`](" + specLink + "/tasks.md): change `- [ ]` to `- [x]`.");
rd.push("4. Run `node scripts/progress.mjs` from the repo root. The matrix, the spec pages and `PROGRESS.md` update.");
rd.push("5. When a module is 100% built and tested, copy [`verifications/_TEMPLATE.md`](./verifications/_TEMPLATE.md) to `verifications/NN-name-verification.md` and fill it in. Then the module becomes **Verified**.");
rd.push("");
rd.push("| Status | Meaning |");
rd.push("|---|---|");
rd.push("| Not started | No task ticked |");
rd.push("| In progress | Some tasks ticked |");
rd.push("| Built, not tested | All build tasks ticked, tests not all ticked |");
rd.push("| Built and tested | All build and test tasks ticked |");
rd.push("| Verified | Built and tested, and the verification report exists |");
rd.push("");
rd.push("## Other files");
rd.push("");
rd.push("| File | What it is |");
rd.push("|---|---|");
rd.push("| `modules.json` | Which tasks belong to which module (edit by hand when modules change) |");
rd.push("| `specs/` | One page per module (made by the script) |");
rd.push("| `verifications/` | One report per finished module (written by hand) |");
rd.push("| `PROGRESS.md`, `progress.json` | The numbers (made by the script) |");
rd.push("| `progress.html` | Optional picture page. Double-click to open (made by the script) |");
rd.push("");
rd.push("---");
rd.push("*Back to [Handhop README](../../README.md)*");
rd.push("");
fs.writeFileSync(path.join(modulesDir, "README.md"), rd.join("\n"));

fs.mkdirSync(path.join(modulesDir, "specs"), { recursive: true });
for (const f of fs.readdirSync(path.join(modulesDir, "specs"))) {
  if (f.endsWith(".md")) fs.unlinkSync(path.join(modulesDir, "specs", f));
}
const groupOf = (t) => (t.database ? "Database" : t.mobile ? "Phone app" : t.web ? "Website" : "Other");
for (const m of modules) {
  const s = [];
  s.push(`# Module ${m.id}: ${m.name}`);
  s.push("");
  s.push(`*Made by \`node scripts/progress.mjs\`. Do not edit by hand. Words come from \`modules.json\` and the task lines from \`tasks.md\`.*`);
  s.push("");
  s.push(`**Status:** ${m.status} | **Built:** ${m.built.done}/${m.built.total} | **Tested:** ${m.tested.done}/${m.tested.total} | **Where:** ${parts(m)}`);
  s.push("");
  s.push("## What this module is");
  s.push("");
  s.push(m.summary);
  s.push("");
  s.push(`**When it is done you can:** ${m.youCan}`);
  s.push("");
  s.push(`**Needs first:** ${m.needs}`);
  s.push("");
  s.push("## Where to read more");
  s.push("");
  s.push(`- Story and requirements: ${m.story} in [spec.md](${specLink}/spec.md) (${m.frs})`);
  s.push(`- Tables: [data-model.md](${specLink}/data-model.md)`);
  s.push(`- Functions: [contracts/](${specLink}/contracts/)`);
  s.push(`- How to check by hand: [quickstart.md](${specLink}/quickstart.md)`);
  s.push("");
  const list = m.taskIds.map((i) => tasks.get(i));
  for (const [title, pick] of [["Build tasks", (t) => !t.isTest], ["Test tasks", (t) => t.isTest]]) {
    const sel = list.filter(pick);
    s.push(`## ${title} (${sel.filter((t) => t.done).length}/${sel.length})`);
    s.push("");
    if (!sel.length) { s.push("None in this module."); s.push(""); continue; }
    for (const g of ["Database", "Phone app", "Website", "Other"]) {
      const items = sel.filter((t) => groupOf(t) === g);
      if (!items.length) continue;
      s.push(`**${g}**`);
      s.push("");
      for (const t of items) s.push(`- [${t.done ? "x" : " "}] T${String(t.id).padStart(3, "0")} ${t.text.length > 220 ? t.text.slice(0, 217) + "..." : t.text}`);
      s.push("");
    }
  }
  s.push("## Verification");
  s.push("");
  s.push(m.verified ? `Report: [${m.verificationFile}](../verifications/${m.verificationFile})` : `Not written yet. When this module is Built and tested, copy [_TEMPLATE.md](../verifications/_TEMPLATE.md) to \`verifications/${m.verificationFile}\`.`);
  s.push("");
  s.push("---");
  s.push("*Back to [Modules](../README.md)*");
  s.push("");
  fs.writeFileSync(path.join(modulesDir, "specs", `${m.id}-${m.slug}.md`), s.join("\n"));
}

// 6. Picture page (one file, no internet needed).
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Handhop build progress</title>
<meta name="claude:search" content="Progress board for the Handhop app build. Shows planning documents, and for each of 13 modules how many build tasks and test tasks are done, with a status label. A progress tracker or build dashboard.">
<style>
:root {
  /* layout: summary tiles on top, then one card per module with two bars (built and tested) */
  --bg: #f5f6f4; --panel: #ffffff; --ink: #1c1f23; --muted: #596069; --line: #d8dad5;
  --built: #1f6f5b; --tested: #3a5fa8; --track: #e6e8e3; --warn: #8a5a00; --good: #1f6f5b;
  --font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #121416; --panel: #1b1e21; --ink: #e7e9ea; --muted: #a0a6ae; --line: #2d3136;
    --built: #4cc2ae; --tested: #7ea3e8; --track: #2a2e33; --warn: #e0b04a; --good: #4cc2ae; color-scheme: dark;
  }
}
:root[data-theme="dark"] {
  --bg: #121416; --panel: #1b1e21; --ink: #e7e9ea; --muted: #a0a6ae; --line: #2d3136;
  --built: #4cc2ae; --tested: #7ea3e8; --track: #2a2e33; --warn: #e0b04a; --good: #4cc2ae; color-scheme: dark;
}
* { box-sizing: border-box; }
html, body { margin: 0; }
body { background: var(--bg); color: var(--ink); font-family: var(--font); line-height: 1.5; }
main { max-width: 1040px; margin: 0 auto; padding: 28px 16px 72px; display: flex; flex-direction: column; gap: 24px; }
h1 { margin: 0 0 4px; font-size: 1.7rem; text-wrap: balance; }
h2 { margin: 0 0 12px; font-size: 1.05rem; }
.sub { margin: 0; color: var(--muted); }
.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.tile, .card { background: var(--panel); border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px; }
.tile .label { color: var(--muted); font-size: .85rem; }
.tile .big { font-size: 1.7rem; font-weight: 650; font-variant-numeric: tabular-nums; }
.tile .of { color: var(--muted); font-size: .85rem; font-variant-numeric: tabular-nums; }
.track { height: 8px; background: var(--track); border-radius: 4px; overflow: hidden; margin-top: 6px; }
.fill { height: 100%; border-radius: 4px; }
.fill.built { background: var(--built); } .fill.tested { background: var(--tested); } .fill.plan { background: var(--good); }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 12px; }
.card { display: flex; flex-direction: column; gap: 10px; }
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
.name { font-weight: 650; }
.id { color: var(--muted); font-variant-numeric: tabular-nums; margin-right: 6px; }
.desc { margin: 0; color: var(--muted); font-size: .9rem; }
.pill { font-size: .75rem; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--line); white-space: nowrap; }
.pill.s-Verified, .pill.s-Built-and-tested { border-color: var(--good); color: var(--good); }
.pill.s-In-progress, .pill.s-Built-not-tested { border-color: var(--warn); color: var(--warn); }
.row { display: grid; grid-template-columns: 56px 1fr auto; align-items: center; gap: 8px; font-size: .85rem; }
.row .track { margin: 0; }
.num { font-variant-numeric: tabular-nums; color: var(--muted); }
.tags { display: flex; flex-wrap: wrap; gap: 6px; }
.tag { font-size: .72rem; color: var(--muted); border: 1px solid var(--line); border-radius: 4px; padding: 1px 6px; }
.plan { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 6px 16px; margin: 0; padding: 0; list-style: none; }
.plan li { display: flex; justify-content: space-between; gap: 8px; border-bottom: 1px solid var(--line); padding: 4px 0; font-size: .9rem; }
.ok { color: var(--good); } .no { color: var(--warn); }
.legend { color: var(--muted); font-size: .85rem; }
@media (prefers-reduced-motion: no-preference) { .fill { transition: width .4s ease; } }
</style>
</head>
<body>
<main>
<header>
<h1>Handhop build progress</h1>
<p class="sub" id="sub"></p>
</header>
<section class="tiles" id="tiles" aria-label="Totals"></section>
<section>
<h2>Modules</h2>
<p class="legend">Built counts build tasks. Tested counts test tasks. A module is Verified when both are 100% and its verification report exists.</p>
<div class="cards" id="cards"></div>
</section>
<section class="card">
<h2>Planning documents</h2>
<ul class="plan" id="plan"></ul>
</section>
</main>
<script>
const data = ${json};
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.textContent = h; return e; };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
document.getElementById("sub").textContent = "Updated " + data.generated + ". " + data.totals.tasksDone + " of " + data.totals.tasksTotal + " tasks ticked.";
const T = data.totals;
const tiles = [
  ["Planning documents", T.planningDone, T.planningTotal, "plan"],
  ["Built", T.builtDone, T.builtTotal, "built"],
  ["Tested", T.testedDone, T.testedTotal, "tested"],
  ["Modules verified", T.modulesVerified, T.modulesTotal, "plan"]
];
const tilesEl = document.getElementById("tiles");
for (const [label, a, b, cls] of tiles) {
  const t = el("div", "tile");
  t.append(el("div", "label", label), el("div", "big", pct(a, b) + "%"), el("div", "of", a + " of " + b));
  const tr = el("div", "track"); const f = el("div", "fill " + cls); f.style.width = pct(a, b) + "%"; tr.append(f); t.append(tr);
  tilesEl.append(t);
}
const cardsEl = document.getElementById("cards");
for (const m of data.modules) {
  const c = el("div", "card");
  const head = el("div", "head");
  const title = el("div", "name"); title.append(el("span", "id", m.id), document.createTextNode(m.name));
  const pill = el("span", "pill s-" + m.status.replace(/[ ,]+/g, "-"), m.status);
  head.append(title, pill);
  c.append(head, el("p", "desc", m.summary));
  for (const [label, k, cls] of [["Built", "built", "built"], ["Tested", "tested", "tested"]]) {
    const r = el("div", "row"); r.append(el("span", "", label));
    const tr = el("div", "track"); const f = el("div", "fill " + cls); f.style.width = m[k].pct + "%"; tr.append(f);
    r.append(tr, el("span", "num", m[k].done + "/" + m[k].total)); c.append(r);
  }
  const tags = el("div", "tags");
  tags.append(el("span", "tag", m.story));
  if (m.parts.database) tags.append(el("span", "tag", "Database"));
  if (m.parts.mobile) tags.append(el("span", "tag", "Phone app"));
  if (m.parts.web) tags.append(el("span", "tag", "Website"));
  tags.append(el("span", "tag", m.frs));
  c.append(tags); cardsEl.append(c);
}
const planEl = document.getElementById("plan");
for (const p of data.planning) {
  const li = el("li"); li.append(el("span", "", p.name), el("span", p.done ? "ok" : "no", p.done ? "Written" : "Missing")); planEl.append(li);
}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(modulesDir, "progress.html"), html);
console.log(`Progress: built ${totals.builtDone}/${totals.builtTotal}, tested ${totals.testedDone}/${totals.testedTotal}, planning ${totals.planningDone}/${totals.planningTotal}`);
