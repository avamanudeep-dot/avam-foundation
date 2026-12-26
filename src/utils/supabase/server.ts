import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Public-key client. Member data is locked from it by row level security;
// the membership system connects with DATABASE_URL (src/lib/server/db.ts).
export const createClient = (cookieStore: Awaited<ReturnType<typeof cookies>>) =>
  createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Server Components cannot set cookies.
        }
      },
    },
  });
