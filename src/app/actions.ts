"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ctx } from "@/lib/auth";
import { sanitizeSaved } from "@/lib/nav";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function saveNav(raw: string): Promise<{ ok: boolean; error?: string }> {
  const c = await ctx();
  if (!c.isAdmin) return { ok: false, error: "Only a system admin can edit the menu." };
  let value;
  try {
    value = sanitizeSaved(JSON.parse(raw));
  } catch (e: any) {
    return { ok: false, error: e?.message || "Invalid menu data" };
  }
  const { error } = await c.sb
    .from("app_settings")
    .upsert({ key: "nav", value, updated_at: new Date().toISOString(), updated_by: c.user?.id ?? null });
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resetNav(): Promise<{ ok: boolean; error?: string }> {
  const c = await ctx();
  if (!c.isAdmin) return { ok: false, error: "Only a system admin can edit the menu." };
  const { error } = await c.sb.from("app_settings").delete().eq("key", "nav");
  if (error) return { ok: false, error: friendly(error.message) };
  revalidatePath("/", "layout");
  return { ok: true };
}

function friendly(msg: string) {
  return /app_settings|relation|schema cache/i.test(msg)
    ? "Menu storage is not set up yet. Run supabase/migrations/0004_app_settings.sql in the Supabase SQL editor, then try again."
    : msg;
}
