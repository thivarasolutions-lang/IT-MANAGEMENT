import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import { ctx, names } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead, btn, Badge } from "@/lib/ui";
import { one, inr } from "@/lib/util";
import { Icon } from "@/components/Icon";

export default async function Approvals({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const c = await ctx();
  const sb = c.sb;
  const [{ data: pend }, { data: hist }] = await Promise.all([
    sb
      .from("purchase_requests")
      .select("id,request_no,item_name,quantity,estimated_cost,reason,hod_recommendation,created_at,requested_by,assets(asset_code,name)")
      .eq("status", "pending")
      .order("created_at"),
    sb
      .from("approval_actions")
      .select("id,decision,comments,approved_amount,decided_at,approver_id,purchase_requests(request_no,item_name)")
      .order("decided_at", { ascending: false })
      .limit(50),
  ]);
  const pr = (pend ?? []) as any[];
  const h = (hist ?? []) as any[];
  const who = await names(sb, [...pr.map((r) => r.requested_by), ...h.map((x) => x.approver_id)]);

  async function decide(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.has("principal")) fail("/approvals", { message: "Only the Principal can approve or reject" });
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    const { error } = await x.sb.from("approval_actions").insert({
      request_id: v("request_id"),
      approver_id: x.user!.id,
      decision: v("decision"),
      comments: v("comments"),
      approved_amount: v("approved_amount"),
    });
    if (error) fail("/approvals", error);
    done("/approvals", "Decision saved and requester notified");
  }

  return (
    <Shell>
      <PageHead
        eyebrow="Governance"
        title="Principal approvals"
        description="A considered checkpoint before campus procurement moves forward."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            {pr.length} awaiting decision
          </span>
        }
      />
      <Flash sp={sp} />

      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-[18px] text-forest-950">Waiting for decision</h2>
            <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted/50">Oldest first</span>
          </div>
          <div className="space-y-4">
            {pr.map((r) => (
              <div key={r.id} className="surface overflow-hidden p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold-50 text-gold-600 ring-1 ring-gold-200/60">
                      <Icon name="cart" className="h-[17px] w-[17px]" />
                    </span>
                    <div>
                      <h3 className="text-[16px] leading-snug text-forest-950">
                        {r.item_name} <span className="font-sans text-[11px] font-medium text-muted">× {r.quantity}</span>
                      </h3>
                      <p className="mt-1 text-[10.5px] text-muted">
                        #{r.request_no} · {who.get(r.requested_by) ?? "—"} · {new Date(r.created_at).toLocaleDateString("en-IN")}
                        {one(r.assets)?.asset_code && ` · ${one(r.assets).asset_code}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/50">Estimated</p>
                    <p className="font-display text-xl text-forest-950">{inr(r.estimated_cost)}</p>
                  </div>
                </div>

                {(r.reason || r.hod_recommendation) && (
                  <div className="mt-3.5 space-y-1.5 rounded-xl border border-line/70 bg-paper/60 px-3.5 py-3 text-[11px] leading-relaxed">
                    {r.reason && <p><span className="font-bold uppercase tracking-[0.1em] text-muted/60">Reason · </span>{r.reason}</p>}
                    {r.hod_recommendation && <p><span className="font-bold uppercase tracking-[0.1em] text-muted/60">HOD · </span>{r.hod_recommendation}</p>}
                  </div>
                )}

                {c.has("principal") ? (
                  <form action={decide} className="mt-4 grid grid-cols-1 gap-2 border-t border-line/80 pt-4 sm:grid-cols-2">
                    <input type="hidden" name="request_id" value={r.id} />
                    <select name="decision" className={inp}>
                      <option value="approved">Approve</option>
                      <option value="rejected">Reject</option>
                      <option value="need_clarification">Need clarification</option>
                    </select>
                    <input name="approved_amount" type="number" step="0.01" defaultValue={r.estimated_cost ?? ""} placeholder="Approved amount ₹" className={inp} />
                    <input name="comments" placeholder="Comments / note" className={inp + " sm:col-span-2"} />
                    <button className={btn + " sm:col-span-2"}>
                      <Icon name="check" className="h-4 w-4" />
                      Submit decision
                    </button>
                  </form>
                ) : (
                  <p className="mt-3 flex items-center gap-2 text-[11px] text-muted">
                    <Icon name="clock" className="h-3.5 w-3.5" />
                    Waiting for the Principal.
                  </p>
                )}
              </div>
            ))}
            {!pr.length && (
              <div className="surface px-5 py-16 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <Icon name="check" className="h-5 w-5" />
                </span>
                <p className="mt-3 font-display text-lg text-forest-950">All clear</p>
                <p className="mt-1 text-[11.5px] text-muted">Nothing is waiting for a decision right now.</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-[18px] text-forest-950">Approval history</h2>
            <span className="flex items-center gap-1 text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/50">
              <Icon name="lock" className="h-2.5 w-2.5" />
              Read-only
            </span>
          </div>
          <div className="surface overflow-hidden">
            <div className="max-h-[720px] divide-y divide-line/80 overflow-y-auto">
              {h.map((x) => (
                <div key={x.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-semibold text-ink">
                        #{one(x.purchase_requests)?.request_no} · {one(x.purchase_requests)?.item_name}
                      </p>
                      <p className="mt-1 text-[10px] text-muted">
                        {who.get(x.approver_id) ?? "—"} · {new Date(x.decided_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                      </p>
                    </div>
                    <Badge v={x.decision} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] text-muted">
                    {x.approved_amount ? <span className="font-semibold text-forest-800">{inr(x.approved_amount)}</span> : null}
                    {x.comments && <span className="italic">“{x.comments}”</span>}
                  </div>
                </div>
              ))}
              {!h.length && <p className="px-5 py-10 text-center text-[11.5px] text-muted">No decisions recorded yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
