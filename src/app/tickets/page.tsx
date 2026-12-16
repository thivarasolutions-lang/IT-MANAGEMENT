import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import Link from "next/link";
import { ctx } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead, Badge, ago } from "@/lib/ui";
import { Icon } from "@/components/Icon";

const STATUSES = ["open", "pending", "in_progress", "waiting_for_approval", "completed", "closed"];

export default async function Tickets({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const status = sp.status ?? "";
  const c = await ctx();
  const sb = c.sb;
  let q = sb
    .from("maintenance_tickets")
    .select("id,ticket_no,description,priority,status,complaint_date,assets(asset_code,name)")
    .order("created_at", { ascending: false })
    .limit(300);
  if (status) q = q.eq("status", status);
  const [{ data: t }, { data: a }] = await Promise.all([
    q,
    sb.from("assets").select("id,asset_code,name").order("asset_code").limit(1000),
  ]);

  async function add(fd: FormData) {
    "use server";
    const x = await ctx();
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    const aid = v("asset_id");
    if (!aid || !v("description")) fail("/tickets", { message: "Asset and problem description are required" });
    const { data: as } = await x.sb.from("assets").select("department_id").eq("id", aid!).maybeSingle();
    const { error } = await x.sb
      .from("maintenance_tickets")
      .insert({
        asset_id: aid,
        description: v("description"),
        priority: v("priority") ?? "medium",
        category: v("category"),
        reported_by: x.user!.id,
        department_id: (as as any)?.department_id ?? null,
      });
    if (error) fail("/tickets", error);
    done("/tickets", "Ticket created");
  }

  const rows = (t ?? []) as any[];

  return (
    <Shell>
      <PageHead
        eyebrow="Support desk"
        title="Tickets & maintenance"
        description="Every complaint, repair and resolution — tracked from first report to sign-off."
        actions={
          <a
            href="#new-ticket"
            className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory shadow-[0_14px_28px_-18px_rgba(7,59,42,.9)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-forest-950 hover:shadow-lift"
          >
            <Icon name="plus" className="h-4 w-4" />
            Raise a ticket
          </a>
        }
      />
      <Flash sp={sp} />

      <details id="new-ticket" className="surface mb-5 overflow-hidden scroll-mt-28" open={!rows.length}>
        <summary className="flex cursor-pointer items-center gap-3 px-5 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
            <Icon name="wrench" className="h-4 w-4" />
          </span>
          <span className="text-[12.5px] font-semibold text-forest-950">Report a problem / create a ticket</span>
          <span className="ml-auto hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
            Service desk
          </span>
        </summary>
        <form action={add} className="grid grid-cols-1 gap-3 border-t border-line/80 p-5 md:grid-cols-3">
          <select name="asset_id" required className={inp}>
            <option value="">Asset *</option>
            {((a ?? []) as any[]).map((x) => (
              <option key={x.id} value={x.id}>
                {x.asset_code} {x.name ?? ""}
              </option>
            ))}
          </select>
          <select name="priority" className={inp} defaultValue="medium">
            <option value="low">Low priority</option>
            <option value="medium">Medium priority</option>
            <option value="high">High priority</option>
            <option value="critical">Critical priority</option>
          </select>
          <select name="category" className={inp}>
            <option value="">Category</option>
            {["Hardware", "Software", "Network", "Printer / Cartridge", "Power / UPS", "Other"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <textarea name="description" required placeholder="Describe the problem *" className={inp + " md:col-span-3"} rows={2} />
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 md:col-span-3">
            <Icon name="plus" className="h-4 w-4" />
            Create ticket
          </button>
        </form>
      </details>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link
          href="/tickets"
          className={
            "whitespace-nowrap rounded-full px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] transition " +
            (!status
              ? "bg-forest-900 text-ivory shadow-sm"
              : "border border-line bg-white/60 text-muted hover:border-forest-200 hover:text-forest-900")
          }
        >
          All
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/tickets?status=${s}`}
            className={
              "whitespace-nowrap rounded-full px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.08em] transition " +
              (status === s
                ? "bg-forest-900 text-ivory shadow-sm"
                : "border border-line bg-white/60 text-muted hover:border-forest-200 hover:text-forest-900")
            }
          >
            {s.replace(/_/g, " ")}
          </Link>
        ))}
      </div>

      <div className="surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>
                {["Ticket", "Asset", "Problem", "Priority", "Status", "Age", ""].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const as = Array.isArray(r.assets) ? r.assets[0] : r.assets;
                const live = !["completed", "closed"].includes(r.status);
                return (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap font-semibold text-forest-800">#{r.ticket_no}</td>
                    <td className="whitespace-nowrap text-[11.5px] text-muted">{as?.asset_code ?? "—"}</td>
                    <td className="max-w-xs truncate text-[12px]">{r.description}</td>
                    <td><Badge v={r.priority} /></td>
                    <td><Badge v={r.status} /></td>
                    <td className="whitespace-nowrap text-[11px] text-muted">
                      {live ? (
                        <span className={ago(r.complaint_date) > 7 ? "font-semibold text-rose-600" : ""}>
                          {ago(r.complaint_date)}d pending
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/tickets/${r.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-line bg-white/70 px-2.5 py-1.5 text-[10.5px] font-semibold text-forest-800 transition hover:border-forest-200 hover:bg-white hover:shadow-sm"
                      >
                        Open
                        <Icon name="arrow-right" className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={7}>
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                        <Icon name="check" className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-forest-950">The desk is quiet</p>
                      <p className="mt-1 text-[11.5px] text-muted">No tickets match this view. Raise one above if something needs attention.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}
