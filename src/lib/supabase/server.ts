import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

// cache(): one client per request, shared by Shell + page (no duplicate work).
export const createClient = cache(async () => {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (c: { name: string; value: string; options?: any }[]) => {
        try { c.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
      },
    },
  });
});
