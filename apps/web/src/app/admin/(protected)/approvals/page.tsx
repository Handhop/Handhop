import type { Metadata } from "next";
import Link from "next/link";

import { ApprovalCard, type Pending } from "@/components/ApprovalCard";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Approvals | Handhop Admin" };

type Row = {
  profile_id: string; full_name: string; phone: string | null; email: string | null; area: string | null;
  id_photo_path: string | null; selfie_path: string | null; signed_up_at: string; total: number;
};

export default async function Approvals({ searchParams }: PageProps<"/admin/approvals">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const { data, error } = await supabase.rpc("admin_list_pending_specialists", { p_page: page });
  const rows = (data ?? []) as Row[];
  const total = rows[0]?.total ?? 0;

  // The Admin's own login may read the ID bucket, so no secret key is needed here.
  const paths = rows.flatMap((r) => [r.id_photo_path, r.selfie_path]).filter((p): p is string => !!p);
  const signed = paths.length ? await supabase.storage.from("ids").createSignedUrls(paths, 600) : null;
  const urlFor = (p: string | null) => signed?.data?.find((s) => s.path === p)?.signedUrl ?? null;

  const items: Pending[] = rows.map((r) => ({
    profile_id: r.profile_id, full_name: r.full_name, phone: r.phone, email: r.email, area: r.area,
    signed_up_at: r.signed_up_at, idUrl: urlFor(r.id_photo_path), selfieUrl: urlFor(r.selfie_path),
  }));

  return (
    <>
      <h1>Specialists waiting for approval</h1>
      <p>Check that the face on the selfie matches the ID, and that the ID looks real.</p>
      {error ? <p role="alert" className="err">We could not load the list. Please refresh.</p> : null}
      {!error && items.length === 0 ? <p className="card">Nobody is waiting. All caught up.</p> : null}
      {items.map((item) => <ApprovalCard key={item.profile_id} item={item} />)}
      {total > 20 ? (
        <div className="row">
          {page > 1 ? <Link href={`/admin/approvals?page=${page - 1}`}>Newer</Link> : null}
          {page * 20 < total ? <Link href={`/admin/approvals?page=${page + 1}`}>Older</Link> : null}
        </div>
      ) : null}
    </>
  );
}
