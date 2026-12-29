import type { Metadata } from "next";
import Link from "next/link";

import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Bookings | Handhop Admin" };

const STATUSES: [string, string][] = [
  ["pending", "Waiting"], ["accepted", "Accepted"], ["on_the_way", "On the way"],
  ["in_progress", "In progress"], ["completed", "Done"], ["cancelled", "Cancelled"], ["disputed", "Problem reported"],
];
const LABEL = new Map(STATUSES);
const PAGE = 25;

export default async function Bookings({ searchParams }: PageProps<"/admin/bookings">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const status = typeof params.status === "string" && LABEL.has(params.status) ? params.status : "";
  const page = Math.max(1, Number(params.page) || 1);

  let query = supabase
    .from("bookings")
    .select("id, status, scheduled_at, area_label, fee_centavos, created_at, categories(name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE, page * PAGE - 1);
  if (status) query = query.eq("status", status);
  const { data, count, error } = await query;
  const suffix = status ? `&status=${status}` : "";

  return (
    <>
      <h1>Bookings</h1>
      <div className="row" aria-label="Filter by status">
        <Link href="/admin/bookings">All</Link>
        {STATUSES.map(([key, label]) => <Link key={key} href={`/admin/bookings?status=${key}`}>{label}</Link>)}
      </div>
      {error ? <p role="alert" className="err">We could not load the bookings. Please refresh.</p> : null}
      {!error && (data ?? []).length === 0 ? <p className="card">No bookings yet.</p> : null}
      {(data ?? []).length > 0 ? (
        <table>
          <thead><tr><th>Booked for</th><th>Service</th><th>Area</th><th>Status</th><th>Fee</th></tr></thead>
          <tbody>
            {(data ?? []).map((b) => {
              const cat = b.categories as unknown as { name: string } | null;
              return (
                <tr key={b.id}>
                  <td>{b.scheduled_at ? new Date(b.scheduled_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "—"}</td>
                  <td>{cat?.name ?? "—"}</td>
                  <td>{b.area_label ?? "—"}</td>
                  <td>{LABEL.get(b.status) ?? b.status}</td>
                  <td>{b.fee_centavos != null ? `₱${(b.fee_centavos / 100).toFixed(2)}` : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}
      <div className="row">
        {page > 1 ? <Link href={`/admin/bookings?page=${page - 1}${suffix}`}>Newer</Link> : null}
        {(count ?? 0) > page * PAGE ? <Link href={`/admin/bookings?page=${page + 1}${suffix}`}>Older</Link> : null}
      </div>
    </>
  );
}
