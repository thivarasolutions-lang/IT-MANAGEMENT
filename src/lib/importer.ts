import ExcelJS from "exceljs";
import { Readable } from "stream";

const ALIASES: Record<string, string> = {
  assetid: "asset_code", assetcode: "asset_code", id: "asset_code", code: "asset_code",
  category: "category", type: "category", assettype: "category",
  name: "name", assetname: "name", computername: "name", brand: "brand", make: "brand", model: "model",
  serialnumber: "serial_number", serial: "serial_number", serialno: "serial_number",
  building: "building", block: "building", lab: "lab", labname: "lab", room: "room", roomnumber: "room", floor: "floor",
  department: "department", dept: "department", status: "status",
  purchasedate: "purchase_date", purchasecost: "purchase_cost", cost: "purchase_cost",
  warrantyexpiry: "warranty_expiry", warranty: "warranty_expiry",
  processor: "processor", cpu: "processor", ram: "ram", storage: "storage",
  os: "os", operatingsystem: "os", ipaddress: "ip_address", ip: "ip_address", macaddress: "mac_address", mac: "mac_address",
};
const SPEC = ["processor", "ram", "storage", "os", "ip_address", "mac_address"];
const CORE = ["name", "brand", "model", "serial_number", "status", "purchase_date", "purchase_cost", "warranty_expiry"];
const one = (x: any) => (Array.isArray(x) ? x[0] : x);
const chunk = <T,>(a: T[], n: number) => { const o: T[][] = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };

function cellText(v: any): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object") {
    if ("result" in v) return cellText(v.result);
    if ("richText" in v) return v.richText.map((r: any) => r.text).join("").trim();
    if ("text" in v) return String(v.text).trim();
    return "";
  }
  return String(v).trim();
}
function toISO(s: string): string | null {
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

export async function readRows(buf: Buffer, filename: string) {
  const wb = new ExcelJS.Workbook();
  let ws: ExcelJS.Worksheet | undefined;
  if (filename.toLowerCase().endsWith(".csv")) ws = await wb.csv.read(Readable.from(buf));
  else { await wb.xlsx.load(buf as any); ws = wb.worksheets[0]; }
  if (!ws) return [];
  const rows: Record<string, string>[] = [];
  let headers: string[] = [];
  ws.eachRow((row, n) => {
    const vals = Array.from(row.values as any[]).slice(1).map(cellText);
    if (n === 1) headers = vals;
    else if (vals.some(v => v)) {
      const o: Record<string, string> = {};
      headers.forEach((h, i) => { if (h) o[h] = vals[i] ?? ""; });
      o.__row = String(n);
      rows.push(o);
    }
  });
  return rows;
}

export function normalize(raw: Record<string, string>) {
  const d: any = { specs: {}, errors: [] as string[], row: raw.__row };
  for (const [h, v] of Object.entries(raw)) {
    if (h === "__row" || v === "") continue;
    const key = ALIASES[h.toLowerCase().replace(/[^a-z0-9]/g, "")];
    if (!key) d.specs[h.trim()] = v;
    else if (SPEC.includes(key)) d.specs[key] = v;
    else d[key] = v;
  }
  if (!d.asset_code) d.errors.push("Asset ID missing");
  for (const k of ["purchase_date", "warranty_expiry"]) if (d[k]) {
    const iso = toISO(d[k]); if (!iso) d.errors.push(`${k} invalid (use DD-MM-YYYY)`); else d[k] = iso;
  }
  if (d.purchase_cost) {
    const n = Number(String(d.purchase_cost).replace(/[₹,\s]/g, ""));
    if (isNaN(n)) d.errors.push("purchase_cost invalid"); else d.purchase_cost = n;
  }
  if (d.status) {
    const s = String(d.status).toLowerCase().replace(/\s+/g, "_");
    const map: any = { working: "working", faulty: "faulty", under_maintenance: "under_maintenance", maintenance: "under_maintenance", scrapped: "scrapped", scrap: "scrapped" };
    if (!map[s]) d.errors.push("status invalid"); else d.status = map[s];
  }
  return d;
}

export type Item = { row: string; asset_code: string; action: "new" | "update" | "same" | "error"; changes: { field: string; from: any; to: any }[]; errors: string[]; data: any };

export async function requireAdmin(sb: any) {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from("user_roles").select("role").eq("user_id", user.id).eq("role", "system_admin").maybeSingle();
  return data ? user : null;
}

export async function plan(sb: any, rows: any[]): Promise<Item[]> {
  const codes = [...new Set(rows.map(r => r.asset_code).filter(Boolean))] as string[];
  const existing: any[] = [];
  for (const c of chunk(codes, 80)) {
    const { data } = await sb.from("assets").select("id,asset_code,name,brand,model,serial_number,status,purchase_date,purchase_cost,warranty_expiry,category_id,location_id,asset_categories(name),asset_specs(specs),locations(lab_name,room_number,buildings(name))").in("asset_code", c);
    existing.push(...(data ?? []));
  }
  const byCode = new Map(existing.map(e => [e.asset_code, e]));
  const seen = new Set<string>();
  return rows.map(d => {
    const errors: string[] = [...(d.errors ?? [])];
    if (d.asset_code) { if (seen.has(d.asset_code)) errors.push("Duplicate Asset ID in file"); seen.add(d.asset_code); }
    const e = byCode.get(d.asset_code);
    if (!e && !d.category) errors.push("Category missing (needed for new asset)");
    const changes: Item["changes"] = [];
    if (!errors.length && e) {
      for (const f of CORE) {
        if (d[f] === undefined) continue;
        const diff = f === "purchase_cost" ? Number(d[f]) !== Number(e[f]) : String(d[f] ?? "") !== String(e[f] ?? "");
        if (diff) changes.push({ field: f, from: e[f], to: d[f] });
      }
      const curCat = one(e.asset_categories)?.name ?? "";
      if (d.category && d.category.toLowerCase() !== curCat.toLowerCase()) changes.push({ field: "category", from: curCat, to: d.category });
      const oldSpecs = one(e.asset_specs)?.specs ?? {};
      for (const [k, v] of Object.entries(d.specs ?? {})) if (String(oldSpecs[k] ?? "") !== String(v)) changes.push({ field: `spec:${k}`, from: oldSpecs[k], to: v });
      if (d.building && (d.lab || d.room)) {
        const target = `${d.building}|${d.lab || d.room}`.toLowerCase();
        const l = e.locations;
        const cur = l ? `${one(l.buildings)?.name ?? ""}|${l.lab_name || l.room_number || ""}`.toLowerCase() : "";
        if (target !== cur) changes.push({ field: "location", from: cur.replace("|", " / "), to: `${d.building} / ${d.lab || d.room}` });
      }
    }
    const action = errors.length ? "error" : !e ? "new" : changes.length ? "update" : "same";
    return { row: d.row, asset_code: d.asset_code, action, changes, errors, data: d } as Item;
  });
}

export async function execute(sb: any, userId: string, items: Item[]) {
  const res = { created: 0, updated: 0, skipped: 0, failed: [] as string[] };
  const cats = new Map<string, string>(((await sb.from("asset_categories").select("id,name")).data ?? []).map((c: any) => [c.name.toLowerCase(), c.id]));
  let college: any = (await sb.from("colleges").select("id").limit(1).maybeSingle()).data;
  const locCache = new Map<string, string | null>();
  const catId = async (name: string) => {
    const k = name.toLowerCase(); if (cats.has(k)) return cats.get(k)!;
    const { data } = await sb.from("asset_categories").insert({ name }).select("id").single();
    cats.set(k, data.id); return data.id as string;
  };
  const locId = async (d: any): Promise<string | null> => {
    if (!d.building || !(d.lab || d.room)) return null;
    const key = [d.building, d.lab || d.room, d.department || ""].join("|").toLowerCase();
    if (locCache.has(key)) return locCache.get(key)!;
    if (!college) college = (await sb.from("colleges").insert({ name: "My College" }).select("id").single()).data;
    let b: any = (await sb.from("buildings").select("id").eq("college_id", college.id).ilike("name", d.building).limit(1).maybeSingle()).data;
    if (!b) b = (await sb.from("buildings").insert({ college_id: college.id, name: d.building }).select("id").single()).data;
    let dept: any = null;
    if (d.department) {
      dept = (await sb.from("departments").select("id").eq("college_id", college.id).ilike("name", d.department).limit(1).maybeSingle()).data;
      if (!dept) dept = (await sb.from("departments").insert({ college_id: college.id, name: d.department }).select("id").single()).data;
    }
    const col = d.lab ? "lab_name" : "room_number";
    let l: any = (await sb.from("locations").select("id").eq("building_id", b.id).ilike(col, d.lab || d.room).limit(1).maybeSingle()).data;
    if (!l) l = (await sb.from("locations").insert({ building_id: b.id, department_id: dept?.id ?? null, floor: d.floor || null, [col]: d.lab || d.room }).select("id").single()).data;
    locCache.set(key, l.id); return l.id as string;
  };
  for (const it of items) {
    if (it.action === "error" || it.action === "same") { res.skipped++; continue; }
    const d = it.data;
    try {
      if (it.action === "new") {
        const lid = await locId(d);
        const dep = lid ? (await sb.from("locations").select("department_id").eq("id", lid).single()).data?.department_id ?? null : null;
        const { data: a, error } = await sb.from("assets").insert({
          asset_code: d.asset_code, category_id: await catId(d.category), name: d.name ?? null, brand: d.brand ?? null, model: d.model ?? null,
          serial_number: d.serial_number ?? null, status: d.status ?? "working", purchase_date: d.purchase_date ?? null,
          purchase_cost: d.purchase_cost ?? null, warranty_expiry: d.warranty_expiry ?? null, location_id: lid, department_id: dep, created_by: userId,
        }).select("id").single();
        if (error) throw error;
        if (Object.keys(d.specs ?? {}).length) await sb.from("asset_specs").insert({ asset_id: a.id, specs: d.specs });
        if (lid) await sb.from("asset_assignments").insert({ asset_id: a.id, location_id: lid });
        res.created++;
      } else {
        const { data: e } = await sb.from("assets").select("id,location_id,asset_specs(specs)").eq("asset_code", d.asset_code).single();
        const patch: any = {};
        for (const c of it.changes) {
          if (CORE.includes(c.field)) patch[c.field] = c.to;
          if (c.field === "category") patch.category_id = await catId(c.to);
        }
        if (Object.keys(patch).length) { const { error } = await sb.from("assets").update(patch).eq("id", e.id); if (error) throw error; }
        if (it.changes.some(c => c.field.startsWith("spec:"))) {
          const { error } = await sb.from("asset_specs").upsert({ asset_id: e.id, specs: { ...(one(e.asset_specs)?.specs ?? {}), ...d.specs } });
          if (error) throw error;
        }
        if (it.changes.some(c => c.field === "location")) {
          const lid = await locId(d);
          if (lid && lid !== e.location_id) {
            const { error } = await sb.from("asset_transfers").insert({ asset_id: e.id, from_location_id: e.location_id, to_location_id: lid, reason: "Bulk import", requested_by: userId, approved_by: userId });
            if (error) throw error;
          }
        }
        res.updated++;
      }
    } catch (err: any) { res.failed.push(`${it.asset_code}: ${err?.message ?? err}`); }
  }
  return res;
}

export const csvEsc = (v: any) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const TEMPLATE_HEADERS = ["Asset ID", "Category", "Name", "Brand", "Model", "Serial Number", "Building", "Lab", "Room", "Department", "Status", "Purchase Date", "Purchase Cost", "Warranty Expiry", "Processor", "RAM", "Storage", "OS", "IP Address", "MAC Address"];
