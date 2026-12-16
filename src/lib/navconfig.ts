import { resolveNav, type NavGroup } from "./nav";

/** Loads the (possibly customised) menu. Falls back to the built-in menu if anything goes wrong. */
export async function loadNav(sb: any): Promise<NavGroup[]> {
  try {
    const { data, error } = await sb.from("app_settings").select("value").eq("key", "nav").maybeSingle();
    if (error || !data?.value) return resolveNav(null);
    return resolveNav(data.value);
  } catch {
    return resolveNav(null);
  }
}
