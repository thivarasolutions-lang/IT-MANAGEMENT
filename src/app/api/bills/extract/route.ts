import { createClient } from "@/lib/supabase/server";
export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return Response.json({ error: "AI scan not configured (ANTHROPIC_API_KEY missing)" }, { status: 501 });
  const file = (await req.formData()).get("file") as File | null;
  if (!file || file.type !== "application/pdf") return Response.json({ error: "PDF required" }, { status: 400 });
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const prompt = `Extract from this document and reply with ONLY JSON, no markdown:
{"doc_type":"invoice|quotation|bill","bill_no":string|null,"vendor_name":string|null,"bill_date":"YYYY-MM-DD"|null,"total_amount":number|null,"tax_amount":number|null,"items":[{"name":string,"qty":number|null,"amount":number|null}]}
Use null when unknown. Amounts are plain numbers without currency symbols.`;
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6", max_tokens: 1000,
      messages: [{ role: "user", content: [{ type: "document", source: { type: "base64", media_type: "application/pdf", data } }, { type: "text", text: prompt }] }] }),
  });
  if (!r.ok) return Response.json({ error: "AI service error " + r.status }, { status: 502 });
  const j = await r.json();
  const text = (j.content ?? []).map((c: any) => c.text ?? "").join("").replace(/```json|```/g, "").trim();
  try { return Response.json(JSON.parse(text)); } catch { return Response.json({ error: "Could not read this document" }, { status: 422 }); }
}
