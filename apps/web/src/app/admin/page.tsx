import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminSignInForm } from "@/components/AdminSignInForm";

export const metadata: Metadata = { title: "Admin sign in | Handhop" };

async function Problem({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const { problem } = await searchParams;
  if (problem !== "not_allowed") return null;
  return <p role="alert" style={{ color: "var(--danger)" }}>This account is not an Admin.</p>;
}

export default function AdminSignIn({ searchParams }: PageProps<"/admin">) {
  return (
    <main>
      <h1>Handhop Admin</h1>
      <p>Sign in with your Admin email and password. You will also type a 6-digit code.</p>
      <Suspense>
        <Problem searchParams={searchParams as Promise<{ problem?: string }>} />
      </Suspense>
      <AdminSignInForm />
    </main>
  );
}
