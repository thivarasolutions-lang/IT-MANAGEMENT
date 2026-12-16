import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ctx } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead, Badge, ago } from "@/lib/ui";
import { inr } from "@/lib/util";
import { Icon } from "@/components/Icon";

export default async function Ticket({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<any> }) {
  const { id } = await params;
  const sp = await searchParams;
  const c = await ctx();
  const sb = c.sb;
  const { data: tk } = await sb
    .from("maintenance_tickets")
    .select("*, assets(id,asset_code,name)")
    .eq("id", id)
    .maybeSingle();
  if (!tk) notFound();
  const t: any = tk;
  const as = Array.isArray(t.assets) ? t.assets[0] : t.assets;
  const usersQ: any = c.isAdmin ? sb.from("profiles").select("id,full_name,email") : Promise.resolve({ data: [] });
  const [{ data: logs }, { data: users }] = await Promise.all([
    sb.from("maintenance_logs").select("*").eq("ticket_id", id).order("logged_at", { ascending: false }),
    usersQ,
  ]);

  async function update(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail(`/tickets/${id}`, { message: "Only System Admin can update tickets" });
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    const { error } = await x.sb
      .from("maintenance_tickets")
      .update({
        status: v("status"),
        assigned_to: v("assigned_to"),
        resolution: v("resolution"),
        cost: v("cost"),
        next_service_date: v("next_service_date"),
      })
      .eq("id", id);
    if (error) fail(`/tickets/${id}`, error);
    done(`/tickets/${id}`, "Ticket updated");
  }

  const live = !["completed", "closed"].includes(t.status);
  const activity = (logs ?? []) as any[];

  return (
    <Shell>
      <Link
        href="/tickets"
        className="mb-4 inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted transition hover:text-forest-900"
      >
        <Icon name="arrow-left" className="h-3.5 w-3.5" />
        All tickets
      </Link>

      <PageHead
        eyebrow={`Service desk · #${t.ticket_no}`}
        title={`Ticket #${t.ticket_no}`}
        description={live ? `Open for ${ago(t.complaint_date)} days — reported on ${t.complaint_date}.` : `Completed ticket, reported on ${t.complaint_date}.`}
        actions={
          <div className="flex items-center gap-2">
            <Badge v={t.status} />
            <Badge v={t.priority} />
          </div>
        }
      />
      <Flash sp={sp} />

      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="surface overflow-hidden">
          <div className="border-b border-line/80 px-6 py-4">
            <p className="eyebrow">The report</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
              <span className="flex items-center gap-1.5">
                <Icon name="assets" className="h-3.5 w-3.5" />
                <Link className="font-semibold text-forest-800 hover:underline" href={`/assets/${as?.id}`}>
                  {as?.asset_code ?? "—"}
                </Link>
                {as?.name}
              </span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span>{t.category ?? "No category"}</span>
              <span className="h-1 w-1 rounded-full bg-line" />
              <span>{t.complaint_date}</span>
            </div>
          </div>
          <div className="p-6">
            <h2 className="text-[17px] text-forest-950">Problem description</h2>
            <p className="mt-2 whitespace-pre-wrap text-[12.5px] leading-[1.8] text-muted">{t.description}</p>

            {t.resolution && (
              <div className="mt-6 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-4">
                <h3 className="flex items-center gap-2 text-[13px] font-semibold text-emerald-900">
                  <Icon name="check" className="h-4 w-4" />
                  Resolution
                </h3>
                <p className="mt-1.5 whitespace-pre-wrap text-[11.5px] leading-relaxed text-emerald-800/80">{t.resolution}</p>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Service cost", value: inr(t.cost) },
                { label: "Completed", value: t.completed_on ?? "—" },
                { label: "Next service", value: t.next_service_date ?? "—" },
                { label: "Age", value: live ? `${ago(t.complaint_date)} days` : "Closed" },
              ].map((x) => (
                <div key={x.label} className="rounded-xl border border-line/70 bg-paper/50 px-3 py-2.5">
                  <p className="text-[8px] font-bold uppercase tracking-[0.14em] text-muted/60">{x.label}</p>
                  <p className="mt-1 text-[12px] font-semibold text-forest-950">{x.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {c.isAdmin ? (
          <form action={update} className="surface h-fit overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line/80 px-5 py-4">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
                <Icon name="wrench" className="h-4 w-4" />
              </span>
              <div>
                <p className="eyebrow">Service update</p>
                <h2 className="mt-0.5 text-[17px] text-forest-950">Update this ticket</h2>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 p-5">
              <select name="status" defaultValue={t.status} className={inp}>
                {["open", "pending", "in_progress", "waiting_for_approval", "completed", "closed"].map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
                ))}
              </select>
              <select name="assigned_to" defaultValue={t.assigned_to ?? ""} className={inp}>
                <option value="">Assign to…</option>
                {((users ?? []) as any[]).map((u) => (
                  <option key={u.id} value={u.id}>{u.full_name || u.email}</option>
                ))}
              </select>
              <input name="cost" type="number" step="0.01" defaultValue={t.cost ?? ""} placeholder="Service cost ₹" className={inp} />
              <input name="next_service_date" type="date" defaultValue={t.next_service_date ?? ""} className={inp} title="Next service date" />
              <textarea name="resolution" defaultValue={t.resolution ?? ""} placeholder="Action taken / resolution" className={inp + " col-span-2"} rows={4} />
              <button className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
                <Icon name="check" className="h-4 w-4" />
                Save update
              </button>
            </div>
          </form>
        ) : (
          <div className="surface h-fit p-6 text-center">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-paper text-muted ring-1 ring-line">
              <Icon name="lock" className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[13px] font-semibold text-forest-950">Read-only view</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">Only the System Admin can update this ticket. You can still follow its progress here.</p>
          </div>
        )}
      </div>

      <div className="surface mt-5 overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
          <div>
            <p className="eyebrow">Trail</p>
            <h2 className="mt-0.5 text-[17px] text-forest-950">Activity history</h2>
          </div>
          <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">{activity.length} entries</span>
        </div>
        <div className="divide-y divide-line/80">
          {activity.map((l) => (
            <div key={l.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" />
                <p className="text-[12px] leading-relaxed text-ink">{l.action_taken}</p>
              </div>
              <span className="text-[9.5px] uppercase tracking-[0.1em] text-muted/55">
                {new Date(l.logged_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
              </span>
            </div>
          ))}
          {!activity.length && <p className="px-5 py-10 text-center text-[11.5px] text-muted">No activity recorded yet.</p>}
        </div>
      </div>
    </Shell>
  );
}
