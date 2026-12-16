import { createClient } from "@/lib/supabase/server";
import { readRows, normalize, plan, requireAdmin } from "@/lib/importer";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const sb = await createClient();
  if (!(await requireAdmin(sb))) return Response.json({ error: "Admin only" }, { status: 403 });
  const file = (await req.formData()).get("file") as File | null;
  if (!file) return Response.json({ error: "No file" }, { status: 400 });
  let raw;
  try { raw = await readRows(Buffer.from(await file.arrayBuffer()), file.name); }
  catch { return Response.json({ error: "Cannot read file. Use .xlsx or .csv" }, { status: 422 }); }
  if (!raw.length) return Response.json({ error: "No data rows found" }, { status: 422 });
  if (raw.length > 2000) return Response.json({ error: "Max 2000 rows per file" }, { status: 422 });
  return Response.json({ items: await plan(sb, raw.map(normalize)) });
}
