import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import Link from "next/link";
import { ctx, names } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead, btn2, Badge } from "@/lib/ui";
import { one, inr } from "@/lib/util";
import { Icon } from "@/components/Icon";

export default async function Purchase({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const c = await ctx();
  const sb = c.sb;
  const [{ data: reqs }, { data: assets }] = await Promise.all([
    sb
      .from("purchase_requests")
      .select("id,request_no,item_name,quantity,estimated_cost,actual_cost,status,reason,hod_recommendation,created_at,requested_by,assets(asset_code)")
      .order("created_at", { ascending: false })
      .limit(200),
    sb.from("assets").select("id,asset_code").order("asset_code").limit(1000),
  ]);
  const rows = (reqs ?? []) as any[];
  const ids = rows.map((r) => r.id);
  const { data: acts } = ids.length
    ? await sb
        .from("approval_actions")
        .select("request_id,decision,comments,approved_amount,decided_at")
        .in("request_id", ids)
        .order("decided_at", { ascending: false })
    : { data: [] as any[] };
  const lastAct = new Map<string, any>();
  ((acts ?? []) as any[]).forEach((a) => {
    if (!lastAct.has(a.request_id)) lastAct.set(a.request_id, a);
  });
  const who = await names(sb, rows.map((r) => r.requested_by));

  async function add(fd: FormData) {
    "use server";
    const x = await ctx();
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    if (!v("item_name")) fail("/purchase", { message: "Item name required" });
    const { error } = await x.sb.from("purchase_requests").insert({
      requested_by: x.user!.id,
      department_id: x.profile?.department_id ?? null,
      item_name: v("item_name"),
      quantity: Number(v("quantity") ?? 1),
      estimated_cost: v("estimated_cost"),
      reason: v("reason"),
      asset_id: v("asset_id"),
      hod_recommendation: v("hod_recommendation"),
    });
    if (error) fail("/purchase", error);
    done("/purchase", "Request sent to the Principal for approval");
  }

  async function purchased(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/purchase", { message: "Admin only" });
    const { error } = await x.sb
      .from("purchase_requests")
      .update({ actual_cost: String(fd.get("actual_cost")) })
      .eq("id", String(fd.get("id")));
    if (error) fail("/purchase", error);
    done("/purchase", "Actual cost saved");
  }

  async function resubmit(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/purchase", { message: "Admin only" });
    const { error } = await x.sb
      .from("purchase_requests")
      .update({ status: "pending" })
      .eq("id", String(fd.get("id")));
    if (error) fail("/purchase", error);
    done("/purchase", "Resubmitted to the Principal");
  }

  const pending = rows.filter((r) => r.status === "pending").length;

  return (
    <Shell>
      <PageHead
        eyebrow="Procurement"
        title="Purchase requests"
        description="Request replacements and new equipment, with HOD recommendations and Principal approval."
        actions={
          <>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              {pending} pending
            </span>
            <a
              href="#new-request"
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory shadow-[0_14px_28px_-18px_rgba(7,59,42,.9)] transition hover:bg-forest-950"
            >
              <Icon name="plus" className="h-4 w-4" />
              New request
            </a>
          </>
        }
      />
      <Flash sp={sp} />

      <details id="new-request" className="surface mb-5 overflow-hidden scroll-mt-28">
        <summary className="flex cursor-pointer items-center gap-3 px-5 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
            <Icon name="cart" className="h-4 w-4" />
          </span>
          <span className="text-[12.5px] font-semibold text-forest-950">New purchase / replacement request</span>
          <span className="ml-auto hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
            Goes to the Principal
          </span>
        </summary>
        <form action={add} className="grid grid-cols-1 gap-3 border-t border-line/80 p-5 md:grid-cols-3">
          <input name="item_name" required placeholder="Item * (e.g. 8 GB RAM)" className={inp} />
          <input name="quantity" type="number" min="1" defaultValue="1" className={inp} aria-label="Quantity" />
          <input name="estimated_cost" type="number" step="0.01" placeholder="Estimated cost ₹" className={inp} />
          <select name="asset_id" className={inp} aria-label="Linked asset">
            <option value="">For asset (optional)</option>
            {((assets ?? []) as any[]).map((a) => (
              <option key={a.id} value={a.id}>{a.asset_code}</option>
            ))}
          </select>
          <input name="reason" placeholder="Reason for the request" className={inp + " md:col-span-2"} />
          {c.has("hod", "system_admin") && (
            <input name="hod_recommendation" placeholder="HOD recommendation (optional)" className={inp + " md:col-span-3"} />
          )}
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 md:col-span-3">
            <Icon name="arrow-right" className="h-4 w-4" />
            Submit for approval
          </button>
        </form>
      </details>

      <div className="surface overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
          <div>
            <p className="eyebrow">Request book</p>
            <h2 className="mt-0.5 text-[17px] text-forest-950">All requests</h2>
          </div>
          <span className="hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
            {rows.length} total
          </span>
        </div>
        <div className="divide-y divide-line/80">
          {rows.map((r) => {
            const a = lastAct.get(r.id);
            return (
              <div key={r.id} className="grid gap-4 px-5 py-4 transition hover:bg-paper/50 lg:grid-cols-[1.5fr_1fr_1fr_auto] lg:items-center">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-paper text-forest-700 ring-1 ring-line/80">
                    <Icon name="cart" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-forest-950">
                      #{r.request_no} · {r.item_name} <span className="text-muted">× {r.quantity}</span>
                      {one(r.assets)?.asset_code && <span className="ml-1.5 font-normal text-muted">({one(r.assets).asset_code})</span>}
                    </p>
                    <p className="mt-1 text-[10px] text-muted">
                      {who.get(r.requested_by) ?? "—"} · {new Date(r.created_at).toLocaleDateString("en-IN")}
                    </p>
                    {r.reason && <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-muted/80">{r.reason}</p>}
                    {r.hod_recommendation && <p className="mt-1 text-[10px] text-forest-700">HOD: {r.hod_recommendation}</p>}
                  </div>
                </div>

                <div>
                  <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/50">Estimated</p>
                  <p className="mt-0.5 text-[12px] font-semibold text-ink">{inr(r.estimated_cost)}</p>
                  {r.actual_cost && <p className="mt-1 text-[10px] text-muted">Actual: {inr(r.actual_cost)}</p>}
                </div>

                <div>
                  {a ? (
                    <>
                      <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/50">Principal decision</p>
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted">
                        <Badge v={a.decision} />
                        {a.approved_amount ? <span>{inr(a.approved_amount)}</span> : null}
                      </p>
                      {a.comments && <p className="mt-1 line-clamp-2 text-[10px] italic text-muted/75">“{a.comments}”</p>}
                    </>
                  ) : (
                    <p className="text-[10.5px] text-muted/60">Awaiting a decision</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-start gap-2 lg:justify-end">
                  <Badge v={r.status} />
                  {c.isAdmin && r.status === "approved" && !r.actual_cost && (
                    <form action={purchased} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={r.id} />
                      <input name="actual_cost" type="number" step="0.01" required placeholder="Actual ₹" className={inp + " w-24 py-1.5 text-[10px]"} />
                      <button className={btn2 + " px-2.5 py-1.5 text-[9.5px]"}>Mark</button>
                    </form>
                  )}
                  {c.isAdmin && r.status === "need_clarification" && (
                    <form action={resubmit}>
                      <input type="hidden" name="id" value={r.id} />
                      <button className={btn2 + " px-2.5 py-1.5 text-[9.5px]"}>Resubmit</button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
          {!rows.length && (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                <Icon name="cart" className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-forest-950">No requests yet</p>
              <p className="mt-1 text-[11.5px] text-muted">Raise the first request above to begin the approval trail.</p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
