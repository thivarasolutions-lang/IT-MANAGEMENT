import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

/** Runs once per request (React cache) — Shell and the page share the result. */
export const ctx = cache(async () => {
  const sb = await createClient();
  // Local token check (no network). The database still enforces every rule through RLS.
  const { data } = await sb.auth.getClaims();
  const claims: any = data?.claims ?? null;
  const user = claims ? { id: String(claims.sub), email: (claims.email as string | undefined) ?? "" } : null;

  let roles: string[] = [];
  let profile: any = null;
  // boot = menu + unread count, delivered by the same single call (null if 0006 is not installed yet)
  let boot: { nav: unknown; unread: number } | null = null;

  if (user) {
    const rpc: any = await sb.rpc("app_context");
    if (!rpc.error && rpc.data) {
      roles = (rpc.data.roles ?? []) as string[];
      profile = rpc.data.profile ?? null;
      boot = { nav: rpc.data.nav ?? null, unread: Number(rpc.data.unread ?? 0) };
    } else {
      const [r, p] = await Promise.all([
        sb.from("user_roles").select("role").eq("user_id", user.id),
        sb.from("profiles").select("full_name,email,department_id").eq("id", user.id).maybeSingle(),
      ]);
      roles = ((r.data ?? []) as any[]).map((x) => x.role);
      profile = p.data;
    }
  }
  return { sb, user, roles, profile, boot, isAdmin: roles.includes("system_admin"), has: (...r: string[]) => r.some((x) => roles.includes(x)) };
});

export async function names(sb: any, ids: string[]) {
  const u = [...new Set(ids.filter(Boolean))]; const m = new Map<string, string>();
  if (!u.length) return m;
  const { data } = await sb.from("profiles").select("id,full_name,email").in("id", u);
  (data ?? []).forEach((p: any) => m.set(p.id, p.full_name || p.email));
  return m;
}
