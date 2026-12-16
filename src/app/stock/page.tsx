import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import { ctx } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead } from "@/lib/ui";
import { one, inr } from "@/lib/util";
import { Icon } from "@/components/Icon";

export default async function Stock({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const c = await ctx();
  const sb = c.sb;
  const [{ data: comps }, { data: txns }, { data: assets }] = await Promise.all([
    sb.from("components").select("id,name,brand,model,part_number,min_stock,component_stock(quantity,storage_location)").order("name"),
    sb.from("component_transactions").select("id,type,quantity,unit_cost,created_at,components(name),assets(asset_code)").order("created_at", { ascending: false }).limit(30),
    sb.from("assets").select("id,asset_code").order("asset_code").limit(1000),
  ]);

  async function addComp(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/stock", { message: "Admin only" });
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    if (!v("name")) fail("/stock", { message: "Name required" });
    const { error } = await x.sb.from("components").insert({
      name: v("name"),
      brand: v("brand"),
      model: v("model"),
      part_number: v("part_number"),
      min_stock: Number(v("min_stock") ?? 0),
    });
    if (error) fail("/stock", error);
    done("/stock", "Component added");
  }

  async function txn(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/stock", { message: "Admin only" });
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    const cid = v("component_id");
    const type = v("type");
    const qty = Number(v("quantity"));
    if (!cid || !type || !(qty > 0)) fail("/stock", { message: "Component, type and quantity are required" });
    const { error } = await x.sb.from("component_transactions").insert({
      component_id: cid,
      type,
      quantity: qty,
      asset_id: v("asset_id"),
      unit_cost: v("unit_cost"),
      performed_by: x.user!.id,
    });
    if (error) fail("/stock", { message: error.message.includes("check constraint") ? "Not enough stock for this issue" : error.message });
    if (type === "issue" && v("asset_id")) {
      const { data: cm } = await x.sb.from("components").select("name,brand,model").eq("id", cid!).single();
      const m: any = cm;
      await x.sb.from("asset_component_history").insert({
        asset_id: v("asset_id"),
        component_type: m.name,
        new_value: [m.brand, m.model].filter(Boolean).join(" "),
        reason: "Issued from stock",
        replaced_by: x.user!.id,
      });
    }
    done("/stock", `Stock ${type} recorded`);
  }

  const list = (comps ?? []) as any[];
  const low = list.filter((k) => (one(k.component_stock)?.quantity ?? 0) <= (k.min_stock ?? 0) && (k.min_stock ?? 0) > 0);
  const tx = (txns ?? []) as any[];

  return (
    <Shell>
      <PageHead
        eyebrow="Operations"
        title="Stock management"
        description="Components, consumables and the quiet movement of parts across the campus."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="boxes" className="h-3 w-3" />
            {list.length} component{list.length === 1 ? "" : "s"}
          </span>
        }
      />
      <Flash sp={sp} />

      {low.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-[11.5px] text-amber-900">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
            <Icon name="alert" className="h-3.5 w-3.5" />
          </span>
          <p className="flex-1">
            <span className="font-semibold">Low stock:</span> {low.map((k) => k.name).join(", ")}
          </p>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em]">
            {low.length} item{low.length === 1 ? "" : "s"}
          </span>
        </div>
      )}

      {c.isAdmin && (
        <div className="mb-5 grid gap-4 md:grid-cols-2">
          <form action={addComp} className="surface overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line/80 px-5 py-3.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
                <Icon name="plus" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-[15px] text-forest-950">Add a component</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 p-5">
              <input name="name" required placeholder="Name * (RAM 8GB DDR4)" className={inp + " col-span-2"} />
              <input name="brand" placeholder="Brand" className={inp} />
              <input name="model" placeholder="Model" className={inp} />
              <input name="part_number" placeholder="Part number" className={inp} />
              <input name="min_stock" type="number" placeholder="Minimum stock" className={inp} />
              <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 col-span-2">
                <Icon name="plus" className="h-4 w-4" />
                Add component
              </button>
            </div>
          </form>

          <form action={txn} className="surface overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line/80 px-5 py-3.5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gold-50 text-gold-600 ring-1 ring-gold-200/60">
                <Icon name="transfer" className="h-3.5 w-3.5" />
              </span>
              <h2 className="text-[15px] text-forest-950">Purchase / issue / return</h2>
            </div>
            <div className="grid grid-cols-2 gap-3 p-5">
              <select name="component_id" required className={inp + " col-span-2"}>
                <option value="">Component *</option>
                {list.map((k) => (
                  <option key={k.id} value={k.id}>{k.name}</option>
                ))}
              </select>
              <select name="type" className={inp}>
                <option value="purchase">Purchase (add)</option>
                <option value="issue">Issue (reduce)</option>
                <option value="return">Return (add)</option>
              </select>
              <input name="quantity" type="number" min="1" required placeholder="Quantity *" className={inp} />
              <select name="asset_id" className={inp}>
                <option value="">Issue to asset (optional)</option>
                {((assets ?? []) as any[]).map((a) => (
                  <option key={a.id} value={a.id}>{a.asset_code}</option>
                ))}
              </select>
              <input name="unit_cost" type="number" step="0.01" placeholder="Unit cost ₹" className={inp} />
              <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 col-span-2">
                <Icon name="check" className="h-4 w-4" />
                Record transaction
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="surface mb-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
          <div>
            <p className="eyebrow">Inventory</p>
            <h2 className="mt-0.5 text-[17px] text-forest-950">Component stock</h2>
          </div>
          <span className="hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
            In stock · minimum
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>{["Component", "Brand / model", "Part no.", "In stock", "Minimum", "Health"].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {list.map((k) => {
                const q = one(k.component_stock)?.quantity ?? 0;
                const isLow = k.min_stock > 0 && q <= k.min_stock;
                return (
                  <tr key={k.id}>
                    <td className="font-semibold text-forest-800">{k.name}</td>
                    <td className="text-[11.5px] text-muted">{[k.brand, k.model].filter(Boolean).join(" ") || "—"}</td>
                    <td className="text-[11.5px] text-muted">{k.part_number ?? "—"}</td>
                    <td className={"font-display text-lg " + (isLow ? "text-rose-600" : "text-forest-950")}>{q}</td>
                    <td className="text-[11.5px] text-muted">{k.min_stock}</td>
                    <td>
                      <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] " + (isLow ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70")}>
                        <span className={"h-1.5 w-1.5 rounded-full " + (isLow ? "bg-rose-500" : "bg-emerald-500")} />
                        {isLow ? "Low" : "Healthy"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!list.length && (
                <tr>
                  <td colSpan={6}>
                    <div className="py-14 text-center">
                      <p className="text-sm font-semibold text-forest-950">No components yet</p>
                      <p className="mt-1 text-[11.5px] text-muted">Add the first component to begin tracking stock.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="surface overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
          <div>
            <p className="eyebrow">Movement</p>
            <h2 className="mt-0.5 text-[17px] text-forest-950">Recent transactions</h2>
          </div>
          <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">Last 30</span>
        </div>
        <div className="divide-y divide-line/80">
          {tx.map((t) => {
            const typeTone =
              t.type === "purchase"
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200/60"
                : t.type === "issue"
                  ? "bg-amber-50 text-amber-700 ring-amber-200/60"
                  : "bg-sky-50 text-sky-700 ring-sky-200/60";
            return (
              <div key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-[11.5px]">
                <span className={"w-20 shrink-0 rounded-full px-2 py-1 text-center text-[8.5px] font-bold uppercase tracking-[0.1em] ring-1 " + typeTone}>
                  {t.type}
                </span>
                <span className="font-semibold text-ink">{t.quantity} × {one(t.components)?.name}</span>
                {one(t.assets)?.asset_code && <span className="text-muted">→ {one(t.assets).asset_code}</span>}
                {t.unit_cost && <span className="text-muted">({inr(t.unit_cost)} each)</span>}
                <span className="ml-auto text-[10px] text-muted/70">
                  {new Date(t.created_at).toLocaleDateString("en-IN")}
                </span>
              </div>
            );
          })}
          {!tx.length && <p className="px-5 py-10 text-center text-[11.5px] text-muted">No transactions recorded yet.</p>}
        </div>
      </div>
    </Shell>
  );
}
