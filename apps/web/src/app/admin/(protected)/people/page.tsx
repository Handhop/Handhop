import type { Metadata } from "next";
import Link from "next/link";

import { BanForm } from "@/components/BanForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "People | Handhop Admin" };

type Person = {
  profile_id: string; full_name: string; phone: string | null; email: string | null;
  role: string; account_state: string; signed_up_at: string; total: number;
};
const ROLE: Record<string, string> = { client: "Client", specialist: "Specialist", admin: "Admin" };
const STATE: Record<string, string> = { active: "Active", blocked: "Blocked for now", banned: "Banned" };
const PAGE = 25;

export default async function People({ searchParams }: PageProps<"/admin/people">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 80) : "";
  const page = Math.max(1, Number(params.page) || 1);

  const { data, error } = await supabase.rpc("admin_list_people", { p_search: q, p_page: page });
  const rows = (data ?? []) as Person[];
  const total = rows[0]?.total ?? 0;
  const qs = q ? `&q=${encodeURIComponent(q)}` : "";

  return (
    <>
      <h1>People</h1>
      <form action="/admin/people" className="row" role="search">
        <label>
          Search by name, email or phone
          <input name="q" defaultValue={q} maxLength={80} />
        </label>
        <button type="submit">Search</button>
        {q ? <Link href="/admin/people">Clear</Link> : null}
      </form>
      {error ? <p role="alert" className="err">We could not load the list. Please refresh.</p> : null}
      {!error && rows.length === 0 ? <p className="card">{q ? "Nobody matches that search." : "Nobody has signed up yet."}</p> : null}
      {rows.length > 0 ? (
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Type</th><th>Status</th><th>Signed up</th><th /></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.profile_id}>
                <td>{p.full_name || "No name"}</td>
                <td>{p.email ?? "—"}</td>
                <td>{p.phone ?? "—"}</td>
                <td>{ROLE[p.role] ?? p.role}</td>
                <td>{STATE[p.account_state] ?? p.account_state}</td>
                <td>{new Date(p.signed_up_at).toLocaleDateString("en-PH", { dateStyle: "medium" })}</td>
                <td>{p.role !== "admin" && p.account_state !== "banned" ? <BanForm id={p.profile_id} name={p.full_name || "this person"} /> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      <div className="row">
        {page > 1 ? <Link href={`/admin/people?page=${page - 1}${qs}`}>Newer</Link> : null}
        {total > page * PAGE ? <Link href={`/admin/people?page=${page + 1}${qs}`}>Older</Link> : null}
      </div>
    </>
  );
}
