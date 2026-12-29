import type { Metadata } from "next";
import { Suspense } from "react";

import { CodeAppSetup } from "@/components/CodeAppSetup";
import { requireAdminSettingUp } from "@/lib/auth";

export const metadata: Metadata = { title: "Set up your code app | Handhop Admin" };

async function Guard() {
  await requireAdminSettingUp();
  return <CodeAppSetup />;
}

export default function Security() {
  return (
    <main>
      <h1>Set up your code app</h1>
      <p>Admins sign in with a password and a 6-digit code. This keeps the platform safe if a password leaks.</p>
      <Suspense>
        <Guard />
      </Suspense>
    </main>
  );
}
