import { createClient } from "@/lib/supabase/server";
import { plan, execute, requireAdmin } from "@/lib/importer";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const sb = await createClient();
  const user = await requireAdmin(sb);
  if (!user) return Response.json({ error: "Admin only" }, { status: 403 });
  const { rows } = await req.json();
  if (!Array.isArray(rows) || rows.length > 2000) return Response.json({ error: "Bad request" }, { status: 400 });
  const items = await plan(sb, rows);
  return Response.json(await execute(sb, user.id, items));
}
