import QRCode from "qrcode";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PrintButton from "@/components/PrintButton";
import { locLabel } from "@/lib/util";

const UUID = /^[0-9a-f-]{36}$/i;

export default async function Labels({ searchParams }: { searchParams: Promise<{ cat?: string; id?: string }> }) {
  const { cat = "", id = "" } = await searchParams;
  const sb = await createClient();
  let q = sb
    .from("assets")
    .select("id,asset_code,name,category_id,locations(lab_name,room_number,buildings(name))")
    .order("asset_code")
    .limit(120);
  if (id && UUID.test(id)) q = q.eq("id", id);
  else if (cat) {
    const { data: c } = await sb.from("asset_categories").select("id").eq("name", cat).maybeSingle();
    if (c) q = q.eq("category_id", (c as any).id);
  }
  const { data } = await q;
  const rows = (data ?? []) as any[];
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const labels = await Promise.all(
    rows.map(async (a) => ({
      ...a,
      svg: await QRCode.toString(`${site}/assets/${a.id}`, { type: "svg", margin: 0, color: { dark: "#0B4F36", light: "#FFFFFF" } }),
    }))
  );

  return (
    <main className="mx-auto max-w-[1000px] p-6">
      <style>{`@page{margin:8mm}@media print{.no-print{display:none!important}body{background:#fff!important}}`}</style>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/assets" className="text-[11px] font-semibold text-muted hover:text-forest-900">← Asset register</Link>
          <h1 className="mt-1 text-2xl text-forest-950">QR labels {cat && `· ${cat}`}</h1>
          <p className="text-[12px] text-muted">{labels.length} labels (max 120 per sheet). Print and stick one on each device.</p>
        </div>
        <PrintButton />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {labels.map((a) => (
          <div key={a.id} className="flex items-center gap-3 rounded-lg border border-stone-400 bg-white p-3 [break-inside:avoid]">
            <div className="h-[84px] w-[84px] shrink-0" dangerouslySetInnerHTML={{ __html: a.svg }} />
            <div className="min-w-0">
              <p className="text-[8px] font-bold uppercase tracking-widest text-stone-500">Thangavelu Engg. College · IT</p>
              <p className="truncate text-[15px] font-bold text-forest-950">{a.asset_code}</p>
              <p className="truncate text-[10px] text-stone-600">{a.name ?? ""}</p>
              <p className="truncate text-[9px] text-stone-500">{locLabel(a.locations)}</p>
              <p className="mt-1 text-[8px] text-stone-500">Scan to view / report a problem</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
