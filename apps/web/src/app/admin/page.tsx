import type { Metadata } from "next";

import { AdminSignInForm } from "@/components/AdminSignInForm";

export const metadata: Metadata = { title: "Admin sign in | Handhop" };

export default function AdminSignIn() {
  return (
    <main>
      <h1>Handhop Admin</h1>
      <p>Sign in with your Admin email and password.</p>
      <AdminSignInForm />
    </main>
  );
}
