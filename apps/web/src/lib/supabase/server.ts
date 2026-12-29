import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** The database connection for server code. It acts as the signed-in person, so the database rules apply to them. */
export async function createClient() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {
            // Pages cannot set cookies. proxy.ts refreshes the sign-in, so this is safe to skip.
          }
        },
      },
    },
  );
}
