import ViewBill from "./ViewBill";
import { locLabel, inr } from "@/lib/util";
import { Badge } from "@/lib/ui";
import { Icon } from "./Icon";

export default function BillsTable({ bills }: { bills: any[] }) {
  if (!bills.length)
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
          <Icon name="receipt" className="h-5 w-5" />
        </span>
        <p className="mt-3 text-sm font-semibold text-forest-950">No bills yet</p>
        <p className="mt-1 max-w-xs text-[11.5px] leading-relaxed text-muted">
          Upload an invoice, quotation or bill to begin the paper trail.
        </p>
      </div>
    );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left">
          <tr>
            {["Date", "Type", "Number", "Vendor", "Asset", "Location", "Amount", ""].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bills.map((b) => (
            <tr key={b.id}>
              <td className="whitespace-nowrap text-[11.5px] text-muted">{b.bill_date ?? "—"}</td>
              <td>
                <Badge v={b.doc_type} />
              </td>
              <td className="whitespace-nowrap font-medium text-ink">{b.bill_no ?? "—"}</td>
              <td className="text-[12px]">{b.vendor_name ?? "—"}</td>
              <td className="whitespace-nowrap text-[11.5px] text-muted">{b.assets?.asset_code ?? "—"}</td>
              <td className="max-w-[180px] truncate text-[11.5px] text-muted">{locLabel(b.locations)}</td>
              <td className="whitespace-nowrap font-semibold text-forest-950">{inr(b.total_amount)}</td>
              <td className="text-right">
                <ViewBill path={b.file_path} title={`${b.doc_type} ${b.bill_no ?? ""} — ${b.vendor_name ?? ""}`} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
