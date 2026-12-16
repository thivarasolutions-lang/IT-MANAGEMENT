import Shell from "@/components/Shell";
import { ctx, names } from "@/lib/auth";
import { PageHead, inp } from "@/lib/ui";
import { Icon } from "@/components/Icon";

const TABLES = [
  "assets",
  "asset_transfers",
  "maintenance_tickets",
  "purchase_requests",
  "approval_actions",
  "asset_component_history",
  "component_transactions",
  "bills",
];

export default async function Audit({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const t = sp.table ?? "";
  const c = await ctx();
  let q = c.sb
    .from("audit_logs")
    .select("id,actor_id,table_name,action,old_data,new_data,created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (t) q = q.eq("table_name", t);
  const { data } = await q;
  const rows = (data ?? []) as any[];
  const who = await names(c.sb, rows.map((r) => r.actor_id));

  return (
    <Shell>
      <PageHead
        eyebrow="Governance"
        title="Audit logs"
        description="A quiet, immutable record of every meaningful change made across the estate."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="scroll" className="h-3 w-3" />
            {rows.length} entries
          </span>
        }
      />

      <form className="surface mb-5 flex flex-wrap items-center gap-2 p-4">
        <select name="table" defaultValue={t} className={inp + " !w-auto min-w-[200px]"}>
          <option value="">All tables</option>
          {TABLES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
          <Icon name="filter" className="h-3.5 w-3.5" />
          Filter
        </button>
        {t && (
          <a href="/audit" className="text-[11px] font-medium text-muted underline decoration-line underline-offset-4 hover:text-forest-800">
            Show all tables
          </a>
        )}
      </form>

      <div className="surface overflow-hidden">
        <div className="divide-y divide-line/80">
          {rows.map((r) => (
            <details key={r.id} className="group px-5 py-4 transition hover:bg-paper/60">
              <summary className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.1em] text-forest-800 ring-1 ring-forest-100">
                  <span className="h-1.5 w-1.5 rounded-full bg-forest-500" />
                  {r.action}
                </span>
                <span className="text-[12px] font-semibold text-ink">{r.table_name}</span>
                <span className="text-[11px] text-muted">{who.get(r.actor_id) ?? "system"}</span>
                <span className="ml-auto text-[10px] text-muted/70">
                  {new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </span>
              </summary>
              <div className="mt-3 grid gap-2 md:grid-cols-2">
                {r.old_data && (
                  <div>
                    <p className="mb-1.5 text-[8.5px] font-bold uppercase tracking-[0.16em] text-muted/60">Before</p>
                    <pre className="max-h-60 overflow-auto rounded-xl border border-line/70 bg-paper/70 p-3 text-[10px] leading-relaxed text-forest-900">
{JSON.stringify(r.old_data, null, 1)}
                    </pre>
                  </div>
                )}
                {r.new_data && (
                  <div>
                    <p className="mb-1.5 text-[8.5px] font-bold uppercase tracking-[0.16em] text-muted/60">After</p>
                    <pre className="max-h-60 overflow-auto rounded-xl border border-line/70 bg-forest-50/40 p-3 text-[10px] leading-relaxed text-forest-900">
{JSON.stringify(r.new_data, null, 1)}
                    </pre>
                  </div>
                )}
              </div>
            </details>
          ))}
          {!rows.length && (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                <Icon name="scroll" className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-forest-950">No log entries</p>
              <p className="mt-1 text-[11.5px] text-muted">Changes will appear here as the estate evolves.</p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
