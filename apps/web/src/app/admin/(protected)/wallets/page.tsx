import type { Metadata } from "next";
import Link from "next/link";

import { FixWalletForm } from "@/components/FixWalletForm";
import { ProblemCard } from "@/components/ProblemCard";
import { TopupCard, type Topup } from "@/components/TopupCard";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Wallets | Handhop Admin" };

type TopupRow = {
  id: string; full_name: string; phone: string | null; email: string | null; amount_centavos: number;
  reference_number: string | null; proof_path: string | null; state: string; created_at: string;
  reviewed_at: string | null; review_note: string | null; total: number;
};
type WalletRow = {
  specialist_id: string; full_name: string; phone: string | null; email: string | null;
  balance_centavos: number; total: number;
};

const TABS = [
  { key: "created", label: "Waiting" },
  { key: "paid", label: "Confirmed" },
  { key: "failed", label: "Rejected" },
];

function pesos(centavos: number): string {
  const text = (centavos / 100).toLocaleString("en-PH", { minimumFractionDigits: centavos % 100 ? 2 : 0, maximumFractionDigits: 2 });
  return `₱${text}`;
}

export default async function Wallets({ searchParams }: PageProps<"/admin/wallets">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const tab = TABS.some((t) => t.key === params.tab) ? String(params.tab) : "created";
  const q = typeof params.q === "string" ? params.q.slice(0, 80) : "";

  const [problemRes, topupRes, walletRes] = await Promise.all([
    supabase.from("payment_problems").select("id, payment_id, kind, detail, created_at").is("resolved_at", null).order("created_at").limit(20),
    supabase.rpc("admin_list_topups", { p_state: tab, p_page: 1 }),
    supabase.rpc("admin_list_wallets", { p_search: q, p_page: 1 }),
  ]);
  const problems = (problemRes.data ?? []) as { id: string; payment_id: string | null; kind: string; detail: string; created_at: string }[];
  const topups = (topupRes.data ?? []) as TopupRow[];
  const wallets = (walletRes.data ?? []) as WalletRow[];

  // The Admin's own login may read the screenshot bucket, so no secret key is needed.
  const paths = topups.map((t) => t.proof_path).filter((p): p is string => !!p);
  const signed = paths.length ? await supabase.storage.from("topup-proofs").createSignedUrls(paths, 600) : null;
  const urlFor = (p: string | null) => signed?.data?.find((s) => s.path === p)?.signedUrl ?? null;

  const waiting: Topup[] = topups.map((t) => ({
    id: t.id, full_name: t.full_name, phone: t.phone, email: t.email, amountText: pesos(t.amount_centavos),
    reference_number: t.reference_number, created_at: t.created_at, proofUrl: urlFor(t.proof_path),
  }));

  return (
    <>
      <h1>Wallets</h1>
      <p>A Specialist pays you first, then sends the reference number. Check your own GCash, Maya or bank before you confirm.</p>

      {problems.length > 0 ? (
        <section aria-label="Payments that need a look">
          <h2>Payments that need a look ({problems.length})</h2>
          <p>PayMongo took the money but we could not add it to a wallet. Check PayMongo, fix the wallet by hand if needed, then mark it as handled.</p>
          {problems.map((p) => <ProblemCard key={p.id} item={p} />)}
        </section>
      ) : null}

      <nav className="row" aria-label="Top-up status">
        {TABS.map((t) => (
          <Link key={t.key} href={`/admin/wallets?tab=${t.key}`} aria-current={t.key === tab ? "page" : undefined}>
            {t.key === tab ? <strong>{t.label}</strong> : t.label}
          </Link>
        ))}
      </nav>

      {topupRes.error ? <p role="alert" className="err">We could not load the top-ups. Please refresh.</p> : null}
      {!topupRes.error && topups.length === 0 ? (
        <p className="card">{tab === "created" ? "No top-ups are waiting." : "Nothing here yet."}</p>
      ) : null}
      {tab === "created" ? waiting.map((item) => <TopupCard key={item.id} item={item} />) : null}
      {tab !== "created" && topups.length > 0 ? (
        <table>
          <thead><tr><th>Specialist</th><th>Amount</th><th>Reference</th><th>Sent</th><th>Checked</th>{tab === "failed" ? <th>Reason</th> : null}</tr></thead>
          <tbody>
            {topups.map((t) => (
              <tr key={t.id}>
                <td>{t.full_name || "No name"}</td>
                <td>{pesos(t.amount_centavos)}</td>
                <td>{t.reference_number ?? "Online"}</td>
                <td>{new Date(t.created_at).toLocaleDateString("en-PH", { dateStyle: "medium" })}</td>
                <td>{t.reviewed_at ? new Date(t.reviewed_at).toLocaleDateString("en-PH", { dateStyle: "medium" }) : "—"}</td>
                {tab === "failed" ? <td>{t.review_note ?? ""}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}

      <h2>Every Specialist&apos;s wallet</h2>
      <form action="/admin/wallets" className="row" role="search">
        <input type="hidden" name="tab" value={tab} />
        <label>
          Search by name, email or phone
          <input name="q" defaultValue={q} maxLength={80} />
        </label>
        <button type="submit">Search</button>
        {q ? <Link href={`/admin/wallets?tab=${tab}`}>Clear</Link> : null}
      </form>
      {walletRes.error ? <p role="alert" className="err">We could not load the wallets. Please refresh.</p> : null}
      {!walletRes.error && wallets.length === 0 ? <p className="card">{q ? "Nobody matches that search." : "No Specialists yet."}</p> : null}
      {wallets.length > 0 ? (
        <table>
          <thead><tr><th>Name</th><th>Phone</th><th>Balance</th><th /></tr></thead>
          <tbody>
            {wallets.map((w) => (
              <tr key={w.specialist_id}>
                <td>{w.full_name || "No name"}</td>
                <td>{w.phone ?? "—"}</td>
                <td><strong>{pesos(w.balance_centavos)}</strong></td>
                <td><FixWalletForm id={w.specialist_id} name={w.full_name || "this Specialist"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </>
  );
}
