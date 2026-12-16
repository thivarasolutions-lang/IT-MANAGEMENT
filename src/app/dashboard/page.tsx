import Link from "next/link";
import Shell from "@/components/Shell";
import BillsTable from "@/components/BillsTable";
import CountUp from "@/components/CountUp";
import { Icon, type IconName } from "@/components/Icon";
import { Badge, ago } from "@/lib/ui";
import { ctx } from "@/lib/auth";
import { inr, one } from "@/lib/util";

export default async function Dashboard() {
  const c = await ctx();
  const sb = c.sb;
  const today = new Date().toISOString().slice(0, 10);
  const in30 = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + "01";
  const count = async (status?: string) => {
    let q = sb.from("assets").select("id", { count: "exact", head: true });
    if (status) q = q.eq("status", status);
    return (await q).count ?? 0;
  };

  const [total, working, faulty, maint, warr, month, recent, openT, pendA, stockQ, recentT] =
    await Promise.all([
      count(),
      count("working"),
      count("faulty"),
      count("under_maintenance"),
      sb.from("assets").select("id", { count: "exact", head: true }).gte("warranty_expiry", today).lte("warranty_expiry", in30),
      sb.from("bills").select("total_amount").neq("doc_type", "quotation").gte("bill_date", monthStart),
      sb.from("bills").select("*, assets(asset_code,name), locations(lab_name,room_number,buildings(name))").order("created_at", { ascending: false }).limit(5),
      sb.from("maintenance_tickets").select("id", { count: "exact", head: true }).in("status", ["open", "pending", "in_progress", "waiting_for_approval"]),
      sb.from("purchase_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      sb.from("components").select("name,min_stock,component_stock(quantity)"),
      sb.from("maintenance_tickets").select("id,ticket_no,description,priority,status,complaint_date,assets(asset_code,name)").order("created_at", { ascending: false }).limit(4),
    ]);

  const stockRows = (stockQ.data ?? []) as any[];
  const lowStockRows = stockRows.filter(
    (k) => k.min_stock > 0 && ((one(k.component_stock)?.quantity ?? 0) <= k.min_stock)
  );
  const lowStock = lowStockRows.length;
  const monthBills = (month.data ?? []) as any[];
  const spend = monthBills.reduce((s, b) => s + Number(b.total_amount ?? 0), 0);
  const workPct = total ? Math.round((working / total) * 100) : 0;
  const other = Math.max(0, total - working - faulty - maint);
  const warrantyCount = warr.count ?? 0;
  const openCount = openT.count ?? 0;
  const pendingCount = pendA.count ?? 0;
  const attention = warrantyCount + lowStock + pendingCount + faulty;

  const hour = Number(
    new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false })
  );
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (c.profile?.full_name || "").trim().split(/\s+/)[0] || "there";
  const dateLabel = new Date().toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const C = 2 * Math.PI * 42;
  const segments = [
    { label: "Working", value: working, color: "#0B4F36" },
    { label: "Under maintenance", value: maint, color: "#C09A4E" },
    { label: "Faulty", value: faulty, color: "#B81B57" },
    { label: "Unclassified", value: other, color: "#DED7C9" },
  ].filter((s) => s.value > 0);
  let offset = 0;
  const donut = segments.map((s) => {
    const len = total ? (s.value / total) * C : 0;
    const seg = { ...s, len, offset };
    offset += len;
    return seg;
  });

  const kpis: {
    label: string;
    value: number;
    icon: IconName;
    note: string;
    href: string;
    tone: string;
    progress?: number;
    prefix?: string;
    live?: boolean;
  }[] = [
    {
      label: "Total assets",
      value: total,
      icon: "assets" as const,
      note: `${working} operational · ${workPct}% healthy`,
      href: "/assets",
      tone: "bg-forest-50 text-forest-800 ring-forest-200/60",
    },
    {
      label: "Working assets",
      value: working,
      icon: "check" as const,
      note: total ? `${workPct}% of the estate` : "Register is empty",
      href: "/assets",
      tone: "bg-emerald-50 text-emerald-700 ring-emerald-200/60",
      progress: workPct,
    },
    {
      label: "Open tickets",
      value: openCount,
      icon: "wrench" as const,
      note: openCount ? "Awaiting resolution" : "All clear today",
      href: "/tickets",
      tone: "bg-amber-50 text-amber-700 ring-amber-200/60",
      live: openCount > 0,
    },
    {
      label: "Spend this month",
      value: spend,
      prefix: "₹",
      icon: "receipt" as const,
      note: `${monthBills.length} bill${monthBills.length === 1 ? "" : "s"} recorded`,
      href: "/bills",
      tone: "bg-plum-50 text-plum-600 ring-plum-200/60",
    },
  ];

  const attentionItems = [
    {
      label: "Warranty expiring",
      sub: "Within the next 30 days",
      value: warrantyCount,
      icon: "clock" as const,
      href: "/assets",
      tone: "text-amber-700 bg-amber-50 ring-amber-200/60",
    },
    {
      label: "Low stock components",
      sub: lowStock ? lowStockRows.slice(0, 2).map((x) => x.name).join(", ") : "At or below minimum",
      value: lowStock,
      icon: "boxes" as const,
      href: "/stock",
      tone: "text-plum-600 bg-plum-50 ring-plum-200/60",
    },
    {
      label: "Pending approvals",
      sub: "Awaiting the Principal",
      value: pendingCount,
      icon: "shield" as const,
      href: "/approvals",
      tone: "text-violet-700 bg-violet-50 ring-violet-200/60",
    },
    {
      label: "Faulty assets",
      sub: "Needing repair or replacement",
      value: faulty,
      icon: "alert" as const,
      href: "/assets",
      tone: "text-rose-700 bg-rose-50 ring-rose-200/60",
    },
  ];

  const quickActions: { label: string; href: string; icon: IconName; roles: string[] | null }[] = [
    { label: "Scan an asset", href: "/scan", icon: "search" as const, roles: null as string[] | null },
    { label: "Raise a ticket", href: "/tickets", icon: "wrench" as const, roles: null },
    { label: "Upload a bill", href: "/bills", icon: "receipt" as const, roles: null },
    { label: "Run a report", href: "/reports", icon: "chart" as const, roles: null },
    { label: "Stock room", href: "/stock", icon: "boxes" as const, roles: null },
  ].filter((a) => !a.roles || c.has(...a.roles)).slice(0, 4);

  const tickets = (recentT.data ?? []) as any[];

  return (
    <Shell>
      {/* ——— Greeting ——— */}
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow flex items-center gap-2.5">
            <span className="h-1 w-1 rounded-full bg-gold-500" />
            {dateLabel}
            <span className="h-px w-8 bg-gold-500/40" />
          </p>
          <h1 className="mt-3 text-[31px] leading-[1.08] text-forest-950 md:text-[38px]">
            {greeting}, <span className="italic text-forest-700">{firstName}.</span>
          </h1>
          <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
            Here is the pulse of the campus IT estate today.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {c.isAdmin && (
            <Link
              href="/import"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/70 px-4 py-2.5 text-[12px] font-semibold text-forest-900 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft"
            >
              <Icon name="upload" className="h-4 w-4" />
              Import assets
            </Link>
          )}
          <Link
            href="/bills"
            className="group inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[12px] font-semibold text-ivory shadow-[0_14px_28px_-18px_rgba(7,59,42,.9)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-forest-950 hover:shadow-lift"
          >
            <Icon name="plus" className="h-4 w-4" />
            Upload bill
            <Icon name="arrow-right" className="h-3.5 w-3.5 opacity-60 transition-transform duration-150 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* ——— KPI cards ——— */}
      <div className="stagger mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.label}
            href={k.href}
            className="group relative overflow-hidden rounded-2xl border border-line/90 bg-white/85 p-5 shadow-soft backdrop-blur-sm transition-all duration-150 ease-silk hover:-translate-y-1 hover:border-gold-300/50 hover:shadow-lift"
          >
            <div className="pointer-events-none absolute -right-10 -top-12 h-28 w-28 rounded-full bg-gold-200/20 blur-2xl transition duration-150 group-hover:bg-gold-300/30" />
            <div className="relative flex items-start justify-between gap-3">
              <p className="pt-1 text-[9.5px] font-bold uppercase tracking-[0.18em] text-muted/85">{k.label}</p>
              <span className={"grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 " + k.tone}>
                <Icon name={k.icon} className="h-[17px] w-[17px]" />
              </span>
            </div>
            <p className="relative mt-4 font-display text-[34px] leading-none tracking-[-0.02em] text-forest-950">
              {k.prefix ? (
                <>
                  {k.prefix}
                  <CountUp value={k.value} />
                </>
              ) : (
                <CountUp value={k.value} />
              )}
            </p>
            <div className="relative mt-3.5 flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 truncate text-[10.5px] text-muted">
                {k.live && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                {k.note}
              </p>
              <Icon
                name="arrow-right"
                className="h-3.5 w-3.5 shrink-0 text-muted/40 transition duration-150 group-hover:translate-x-1 group-hover:text-forest-800"
              />
            </div>
            {typeof k.progress === "number" && (
              <div className="relative mt-3 h-1 overflow-hidden rounded-full bg-forest-900/8">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-forest-700 to-forest-500 transition-all duration-150"
                  style={{ width: `${Math.min(100, k.progress)}%` }}
                />
              </div>
            )}
          </Link>
        ))}
      </div>

      {/* ——— Overview grid ——— */}
      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {/* Asset health */}
          <section className="surface relative overflow-hidden p-6">
            <div className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-forest-100/40 blur-3xl" />
            <div className="relative flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Estate pulse</p>
                <h2 className="mt-2 text-[21px] text-forest-950">Asset health</h2>
              </div>
              <Link
                href="/assets"
                className="group flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-forest-700 transition hover:text-forest-950"
              >
                Full register
                <Icon name="arrow-right" className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="relative mt-6 flex flex-col items-center gap-8 sm:flex-row sm:gap-10">
              <div className="relative h-[152px] w-[152px] shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" r="42" fill="none" stroke="#EFE9DE" strokeWidth="13" />
                  {donut.map((s) => (
                    <circle
                      key={s.label}
                      cx="60"
                      cy="60"
                      r="42"
                      fill="none"
                      stroke={s.color}
                      strokeWidth="13"
                      strokeDasharray={`${Math.max(0, s.len - 2.5)} ${C}`}
                      strokeDashoffset={-s.offset}
                      strokeLinecap="butt"
                      className="transition-all duration-150"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 grid place-items-center text-center">
                  <div>
                    <p className="font-display text-[34px] leading-none text-forest-950">
                      <CountUp value={workPct} />
                      <span className="text-[17px] text-forest-700">%</span>
                    </p>
                    <p className="mt-1.5 text-[8.5px] font-bold uppercase tracking-[0.18em] text-muted/70">operational</p>
                  </div>
                </div>
              </div>

              <div className="w-full flex-1 space-y-3">
                {[
                  { label: "Working", value: working, color: "bg-forest-800", pill: "text-forest-900" },
                  { label: "Under maintenance", value: maint, color: "bg-gold-500", pill: "text-amber-800" },
                  { label: "Faulty", value: faulty, color: "bg-plum-600", pill: "text-rose-800" },
                  { label: "Unclassified", value: other, color: "bg-[#DED7C9]", pill: "text-muted" },
                ].map((s) => {
                  const pct = total ? Math.round((s.value / total) * 100) : 0;
                  return (
                    <div key={s.label} className="group">
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="flex items-center gap-2 text-muted">
                          <span className={"h-2 w-2 rounded-full " + s.color} />
                          {s.label}
                        </span>
                        <span className="flex items-baseline gap-2">
                          <span className={"font-semibold " + s.pill}>{s.value}</span>
                          <span className="w-8 text-right text-[10px] text-muted/60">{pct}%</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-forest-900/[0.06]">
                        <div
                          className={"h-full rounded-full " + s.color}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between border-t border-line/80 pt-3.5">
                  <span className="text-[10.5px] text-muted">Total registered assets</span>
                  <span className="font-display text-lg text-forest-950">{total}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Recent bills */}
          <section className="surface overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-6 py-5">
              <div>
                <p className="eyebrow">Finance</p>
                <h2 className="mt-1.5 text-[21px] text-forest-950">Recent bills</h2>
              </div>
              <Link
                href="/bills"
                className="group flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-forest-700 transition hover:text-forest-950"
              >
                All bills
                <Icon name="arrow-right" className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="px-2 pb-2 pt-1">
              <BillsTable bills={(recent.data ?? []) as any[]} />
            </div>
          </section>
        </div>

        {/* Right rail */}
        <div className="space-y-5">
          <section className="surface relative overflow-hidden p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Attention</p>
                <h2 className="mt-2 text-[21px] text-forest-950">Needs a look</h2>
              </div>
              <span className="grid h-9 min-w-9 place-items-center rounded-full bg-forest-900 px-2 font-display text-sm text-ivory">
                {attention}
              </span>
            </div>

            <div className="mt-5 divide-y divide-line/80">
              {attentionItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center gap-3.5 py-3.5 first:pt-0 last:pb-0"
                >
                  <span className={"grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 " + item.tone}>
                    <Icon name={item.icon} className="h-[15px] w-[15px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-semibold text-ink">{item.label}</span>
                    <span className="mt-0.5 block truncate text-[10px] text-muted/75">{item.sub}</span>
                  </span>
                  <span className={"font-display text-lg " + (item.value ? "text-forest-950" : "text-muted/40")}>
                    {item.value}
                  </span>
                  <Icon
                    name="arrow-right"
                    className="h-3.5 w-3.5 text-muted/30 transition duration-150 group-hover:translate-x-0.5 group-hover:text-forest-800"
                  />
                </Link>
              ))}
            </div>
          </section>

          <section className="surface p-6">
            <p className="eyebrow">Shortcuts</p>
            <h2 className="mt-2 text-[21px] text-forest-950">Quick actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {quickActions.map((a) => (
                <Link
                  key={a.label}
                  href={a.href}
                  className="group rounded-xl border border-line/90 bg-paper/60 p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-forest-200 hover:bg-white hover:shadow-soft"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest-50 text-forest-800 ring-1 ring-forest-100 transition group-hover:bg-forest-900 group-hover:text-ivory">
                    <Icon name={a.icon} className="h-[15px] w-[15px]" />
                  </span>
                  <span className="mt-2.5 block text-[11px] font-semibold leading-snug text-ink">{a.label}</span>
                </Link>
              ))}
            </div>
          </section>

          <div className="relative overflow-hidden rounded-2xl bg-forest-950 p-6 text-ivory shadow-lift">
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-gold-400/15 blur-2xl" />
            <p className="font-display text-[19px] italic leading-snug text-gold-100">
              “A place for everything, and everything in its place.”
            </p>
            <div className="mt-4 flex items-center gap-2.5">
              <span className="h-px w-8 bg-gold-400/60" />
              <p className="text-[8.5px] font-bold uppercase tracking-[0.22em] text-ivory/45">
                The campus IT desk
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ——— Recent tickets ——— */}
      <section className="surface mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-6 py-5">
          <div>
            <p className="eyebrow">Support desk</p>
            <h2 className="mt-1.5 text-[21px] text-forest-950">Recent tickets</h2>
          </div>
          <Link
            href="/tickets"
            className="group flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-forest-700 transition hover:text-forest-950"
          >
            Open the desk
            <Icon name="arrow-right" className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>
                {["Ticket", "Asset", "Problem", "Priority", "Status", "Age"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => {
                const asset = one(t.assets);
                const live = !["completed", "closed"].includes(t.status);
                return (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/tickets/${t.id}`} className="font-semibold text-forest-800 hover:underline">
                        #{t.ticket_no}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap text-muted">{asset?.asset_code ?? "—"}</td>
                    <td className="max-w-xs truncate">{t.description}</td>
                    <td><Badge v={t.priority} /></td>
                    <td><Badge v={t.status} /></td>
                    <td className="whitespace-nowrap text-[11px] text-muted">
                      {live ? (
                        <span className={ago(t.complaint_date) > 7 ? "font-semibold text-rose-600" : ""}>
                          {ago(t.complaint_date)}d pending
                        </span>
                      ) : (
                        "Closed"
                      )}
                    </td>
                  </tr>
                );
              })}
              {!tickets.length && (
                <tr>
                  <td colSpan={6} className="text-center text-muted">
                    No tickets yet — the desk is quiet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Shell>
  );
}
