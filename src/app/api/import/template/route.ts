import { TEMPLATE_HEADERS, csvEsc } from "@/lib/importer";
export async function GET() {
  const rows = [
    ["LAB2-PC-001", "Computer", "Lab 2 PC 1", "HP", "ProDesk 400", "SN12345", "Main Block", "Lab 2", "", "CSE", "working", "15-06-2024", "42000", "14-06-2027", "i5-12400", "8GB", "256GB SSD", "Windows 11", "192.168.2.11", ""],
    ["LAB2-RTR-001", "Network Device", "Lab 2 Router", "TP-Link", "Archer C6", "RT998", "Main Block", "Lab 2", "", "CSE", "working", "01-08-2024", "3500", "31-07-2026", "", "", "", "", "192.168.2.1", ""],
  ];
  const csv = "\uFEFF" + [TEMPLATE_HEADERS, ...rows].map(r => r.map(csvEsc).join(",")).join("\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="asset-import-template.csv"' } });
}
