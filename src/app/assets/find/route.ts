import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** /assets/find?code=LAB2-PC-001  →  opens that asset (used by the scanner and USB barcode guns). */
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("code") ?? "").trim().slice(0, 80);
  if (code) {
    const sb = await createClient();
    const { data } = await sb
      .from("assets")
      .select("id")
      .ilike("asset_code", code.replace(/[\\%_]/g, "\\$&"))
      .limit(1)
      .maybeSingle();
    if (data) return NextResponse.redirect(new URL(`/assets/${(data as any).id}`, req.url));
  }
  return NextResponse.redirect(new URL(`/scan?notfound=${encodeURIComponent(code)}`, req.url));
}
