import { createClient } from "@/lib/supabase/server";
import { TEMPLATE_HEADERS, csvEsc } from "@/lib/importer";
const one = (x: any) => (Array.isArray(x) ? x[0] : x);
export async function GET() {
  const sb = await createClient();
  const { data } = await sb.from("assets").select("asset_code,name,brand,model,serial_number,status,purchase_date,purchase_cost,warranty_expiry,asset_categories(name),locations(lab_name,room_number,buildings(name)),asset_specs(specs)").order("asset_code").limit(5000);
  const dmy = (s: string | null) => (s ? s.split("-").reverse().join("-") : "");
  const rows = ((data ?? []) as any[]).map(a => {
    const l = a.locations, sp = one(a.asset_specs)?.specs ?? {};
    return [a.asset_code, one(a.asset_categories)?.name, a.name, a.brand, a.model, a.serial_number, one(l?.buildings)?.name, l?.lab_name, l?.room_number, "", a.status,
      dmy(a.purchase_date), a.purchase_cost, dmy(a.warranty_expiry), sp.processor, sp.ram, sp.storage, sp.os, sp.ip_address, sp.mac_address];
  });
  const csv = "\uFEFF" + [TEMPLATE_HEADERS, ...rows].map(r => r.map(csvEsc).join(",")).join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="assets-export.csv"' } });
}
