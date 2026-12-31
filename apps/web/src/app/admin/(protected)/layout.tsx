import Link from "next/link";
import { Suspense } from "react";

import { requireAdmin } from "@/lib/auth";

const LINKS = [
  { href: "/admin/approvals", label: "Approvals" },
  { href: "/admin/wallets", label: "Wallets" },
  { href: "/admin/people", label: "People" },
  { href: "/admin/bookings", label: "Bookings" },
  { href: "/admin/categories", label: "Categories and areas" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/progress", label: "Progress" },
];

async function Gate({ children }: { children: React.ReactNode }) {
  const { name } = await requireAdmin();
  return (
    <>
      <header className="admin-bar">
        <strong>Handhop Admin</strong>
        <nav aria-label="Admin">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>{l.label}</Link>
          ))}
        </nav>
        <span className="muted">{name}</span>
      </header>
      <div className="admin-body">{children}</div>
    </>
  );
}

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="admin-body muted">Loading…</p>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
