import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import { csvEsc } from "@/lib/importer";
import { locLabel, one } from "@/lib/util";
export const runtime = "nodejs";
type R = [string[], any[][]];
const ASSET_SEL = "asset_code,name,brand,model,serial_number,status,purchase_date,purchase_cost,warranty_expiry,asset_categories(name),locations(lab_name,room_number,buildings(name))";
const assetRow = (a: any) => [a.asset_code, a.name, one(a.asset_categories)?.name, a.brand, a.model, a.serial_number, locLabel(a.locations), a.status, a.purchase_date, a.purchase_cost, a.warranty_expiry];
const AH = ["Asset ID", "Name", "Category", "Brand", "Model", "Serial", "Location", "Status", "Purchase Date", "Cost", "Warranty Expiry"];
const REPORTS: Record<string, { title: string; run: (sb: any) => Promise<R> }> = {
  assets: { title: "Complete Asset Register", run: async sb => [AH, ((await sb.from("assets").select(ASSET_SEL).order("asset_code").limit(10000)).data ?? []).map(assetRow)] },
  faulty: { title: "Faulty / Under Maintenance Assets", run: async sb => [AH, ((await sb.from("assets").select(ASSET_SEL).in("status", ["faulty", "under_maintenance"]).order("asset_code")).data ?? []).map(assetRow)] },
  warranty: { title: "Warranty Expiry (next 90 days & expired)", run: async sb => [AH, ((await sb.from("assets").select(ASSET_SEL).not("warranty_expiry", "is", null).lte("warranty_expiry", new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10)).order("warranty_expiry")).data ?? []).map(assetRow)] },
  tickets: { title: "Maintenance / Complaint Tickets", run: async sb => [["Ticket", "Asset", "Problem", "Category", "Priority", "Status", "Reported", "Completed", "Cost", "Resolution"],
    ((await sb.from("maintenance_tickets").select("ticket_no,description,category,priority,status,complaint_date,completed_on,cost,resolution,assets(asset_code)").order("ticket_no", { ascending: false }).limit(10000)).data ?? []).map((t: any) => [t.ticket_no, one(t.assets)?.asset_code, t.description, t.category, t.priority, t.status, t.complaint_date, t.completed_on, t.cost, t.resolution])] },
  cost: { title: "Total Maintenance Cost (by completed ticket)", run: async sb => [["Ticket", "Asset", "Completed", "Cost"],
    ((await sb.from("maintenance_tickets").select("ticket_no,completed_on,cost,assets(asset_code)").not("cost", "is", null).order("completed_on", { ascending: false })).data ?? []).map((t: any) => [t.ticket_no, one(t.assets)?.asset_code, t.completed_on, t.cost])] },
  stock: { title: "Component Stock", run: async sb => [["Component", "Brand", "Model", "Part No.", "In Stock", "Minimum"],
    ((await sb.from("components").select("name,brand,model,part_number,min_stock,component_stock(quantity)").order("name")).data ?? []).map((k: any) => [k.name, k.brand, k.model, k.part_number, one(k.component_stock)?.quantity ?? 0, k.min_stock])] },
  consumption: { title: "Stock Consumption (all transactions)", run: async sb => [["Date", "Type", "Component", "Qty", "Asset", "Unit Cost"],
    ((await sb.from("component_transactions").select("created_at,type,quantity,unit_cost,components(name),assets(asset_code)").order("created_at", { ascending: false }).limit(10000)).data ?? []).map((t: any) => [t.created_at?.slice(0, 10), t.type, one(t.components)?.name, t.quantity, one(t.assets)?.asset_code, t.unit_cost])] },
  purchases: { title: "Purchase Requests (all statuses)", run: async sb => [["Request", "Item", "Qty", "Estimated", "Actual", "Status", "Date", "Reason"],
    ((await sb.from("purchase_requests").select("request_no,item_name,quantity,estimated_cost,actual_cost,status,created_at,reason").order("request_no", { ascending: false }).limit(10000)).data ?? []).map((p: any) => [p.request_no, p.item_name, p.quantity, p.estimated_cost, p.actual_cost, p.status, p.created_at?.slice(0, 10), p.reason])] },
  transfers: { title: "Asset Transfer Report", run: async sb => {
    const L = new Map(((await sb.from("locations").select("id,lab_name,room_number,buildings(name)")).data ?? []).map((l: any) => [l.id, locLabel(l)]));
    return [["Date", "Asset", "From", "To", "Reason"], ((await sb.from("asset_transfers").select("transfer_date,from_location_id,to_location_id,reason,assets(asset_code)").order("transfer_date", { ascending: false }).limit(10000)).data ?? []).map((t: any) => [t.transfer_date, one(t.assets)?.asset_code, L.get(t.from_location_id), L.get(t.to_location_id), t.reason])]; } },
  replacements: { title: "Component Replacement Report", run: async sb => [["Date", "Asset", "Component", "Old", "New", "Reason", "Cost"],
    ((await sb.from("asset_component_history").select("replaced_on,component_type,old_value,new_value,reason,cost,assets(asset_code)").order("replaced_on", { ascending: false }).limit(10000)).data ?? []).map((h: any) => [h.replaced_on, one(h.assets)?.asset_code, h.component_type, h.old_value, h.new_value, h.reason, h.cost])] },
  bills: { title: "Bills / Invoices / Quotations", run: async sb => [["Date", "Type", "Bill No", "Vendor", "Asset", "Amount", "GST"],
    ((await sb.from("bills").select("bill_date,doc_type,bill_no,vendor_name,total_amount,tax_amount,assets(asset_code)").order("bill_date", { ascending: false }).limit(10000)).data ?? []).map((b: any) => [b.bill_date, b.doc_type, b.bill_no, b.vendor_name, one(b.assets)?.asset_code, b.total_amount, b.tax_amount])] },
};
export async function GET(req: Request) {
  const u = new URL(req.url); const type = u.searchParams.get("type") ?? ""; const fmt = u.searchParams.get("format") ?? "xlsx";
  const rep = REPORTS[type]; if (!rep) return Response.json({ error: "Unknown report" }, { status: 400 });
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser(); if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const [h, rows] = await rep.run(sb);
  if (fmt === "csv") {
    const csv = "\uFEFF" + [h, ...rows].map(r => r.map(csvEsc).join(",")).join("\n");
    return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${type}.csv"` } });
  }
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet(rep.title.slice(0, 30));
  ws.addRow(h); ws.getRow(1).font = { bold: true }; rows.forEach(r => ws.addRow(r)); ws.columns.forEach(col => { col.width = 20; });
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as any, { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": `attachment; filename="${type}.xlsx"` } });
}
