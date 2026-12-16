import Shell from "@/components/Shell";
import BillsTable from "@/components/BillsTable";
import BillUploader from "@/components/BillUploader";
import { Icon } from "@/components/Icon";
import { createClient } from "@/lib/supabase/server";
import { locLabel, inr } from "@/lib/util";
import { PageHead, inp } from "@/lib/ui";

export default async function Bills({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const { q = "", type = "" } = await searchParams;
  const sb = await createClient();
  let query = sb
    .from("bills")
    .select("*, assets(asset_code,name), locations(lab_name,room_number,buildings(name))")
    .order("created_at", { ascending: false })
    .limit(200);
  const clean = q.replace(/[,()%]/g, " ").trim();
  if (clean) query = query.or(`bill_no.ilike.%${clean}%,vendor_name.ilike.%${clean}%,notes.ilike.%${clean}%`);
  if (type) query = query.eq("doc_type", type);
  const [{ data: bills }, { data: a }, { data: l }] = await Promise.all([
    query,
    sb.from("assets").select("id,asset_code,name"),
    sb.from("locations").select("id,lab_name,room_number,buildings(name)"),
  ]);
  const list = (bills ?? []) as any[];
  const total = list.filter((b) => b.doc_type !== "quotation").reduce((s, b) => s + Number(b.total_amount ?? 0), 0);

  return (
    <Shell>
      <PageHead
        eyebrow="Finance & records"
        title="Bills & invoices"
        description="Every vendor document, quotation and invoice in one searchable paper trail."
        actions={
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/70 px-4 py-2.5 shadow-soft">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
              <Icon name="rupee" className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-muted/70">Recorded spend</p>
              <p className="font-display text-lg leading-tight text-forest-950">{inr(total)}</p>
            </div>
          </div>
        }
      />

      <BillUploader
        assets={((a ?? []) as any[]).map((x) => ({ id: x.id, label: `${x.asset_code} ${x.name ?? ""}` }))}
        locations={((l ?? []) as any[]).map((x) => ({ id: x.id, label: locLabel(x) }))}
      />

      <div className="surface mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
          <form className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative min-w-[190px] flex-1 sm:max-w-xs">
              <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/60" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search bill no, vendor…"
                className={inp + " pl-10"}
              />
            </div>
            <select name="type" defaultValue={type} className={inp + " !w-auto min-w-[130px]"}>
              <option value="">All types</option>
              <option value="invoice">Invoices</option>
              <option value="quotation">Quotations</option>
              <option value="bill">Bills</option>
            </select>
            <button className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
              <Icon name="filter" className="h-3.5 w-3.5" />
              Filter
            </button>
            {(q || type) && (
              <a href="/bills" className="text-[11px] font-medium text-muted underline decoration-line underline-offset-4 hover:text-forest-800">
                Reset
              </a>
            )}
          </form>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted/60">
            {list.length} document{list.length === 1 ? "" : "s"}
          </p>
        </div>
        <BillsTable bills={list} />
      </div>
    </Shell>
  );
}
