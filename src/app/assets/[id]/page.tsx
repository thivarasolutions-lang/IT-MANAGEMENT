import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import BillsTable from "@/components/BillsTable";
import BillUploader from "@/components/BillUploader";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ctx } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead, Badge } from "@/lib/ui";
import { locLabel, inr, one } from "@/lib/util";
import { Icon } from "@/components/Icon";

export default async function AssetPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<any> }) {
  const { id } = await params;
  const sp = await searchParams;
  const c = await ctx();
  const sb = c.sb;
  const here = `/assets/${id}`;
  const { data: a } = await sb
    .from("assets")
    .select("*, asset_categories(name), locations(id,lab_name,room_number,buildings(name))")
    .eq("id", id)
    .maybeSingle();
  if (!a) notFound();
  const asset: any = a;
  const catName = one(asset.asset_categories)?.name ?? "";
  const isPrinter = catName === "Printer";
  const [{ data: bills }, { data: locs }, { data: tickets }, { data: hist }, { data: trs }, { data: specs }, cart, cnt] =
    await Promise.all([
      sb.from("bills").select("*, assets(asset_code,name), locations(lab_name,room_number,buildings(name))").eq("asset_id", id).order("bill_date", { ascending: false }),
      sb.from("locations").select("id,lab_name,room_number,buildings(name)"),
      sb.from("maintenance_tickets").select("id,ticket_no,description,status,priority,complaint_date,completed_on,cost,resolution").eq("asset_id", id).order("complaint_date", { ascending: false }),
      sb.from("asset_component_history").select("*").eq("asset_id", id).order("replaced_on", { ascending: false }),
      sb.from("asset_transfers").select("id,from_location_id,to_location_id,transfer_date,reason").eq("asset_id", id).order("created_at", { ascending: false }),
      sb.from("asset_specs").select("specs").eq("asset_id", id).maybeSingle(),
      isPrinter ? sb.from("printer_cartridge_logs").select("*").eq("asset_id", id).order("replaced_on", { ascending: false }) : Promise.resolve({ data: [] as any[] }),
      isPrinter ? sb.from("printer_counter_logs").select("*").eq("asset_id", id).order("recorded_on", { ascending: false }).limit(10) : Promise.resolve({ data: [] as any[] }),
    ]);
  const L = new Map(((locs ?? []) as any[]).map((l) => [l.id, locLabel(l)]));
  const sp2: Record<string, any> = (specs as any)?.specs ?? {};
  const qr = await QRCode.toDataURL(`${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/assets/${id}`, {
    width: 220,
    margin: 1,
    color: { dark: "#0B4F36", light: "#FFFFFF" },
  });
  const days = asset.warranty_expiry
    ? Math.ceil((new Date(asset.warranty_expiry).getTime() - Date.now()) / 86400000)
    : null;
  const v = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim() || null;

  async function report(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.user) fail(here, { message: "Please sign in again" });
    const d = v(fd, "description");
    if (!d) fail(here, { message: "Please describe the problem" });
    const { error } = await x.sb.from("maintenance_tickets").insert({
      asset_id: id,
      description: d,
      priority: v(fd, "priority") ?? "medium",
      category: v(fd, "category"),
      reported_by: x.user!.id,
      department_id: asset.department_id ?? null,
    });
    if (error) fail(here, error);
    done(here, "Problem reported — the IT admin has been notified");
  }

  async function addHist(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail(here, { message: "Admin only" });
    if (!v(fd, "component_type")) fail(here, { message: "Component type required" });
    const { error } = await x.sb.from("asset_component_history").insert({
      asset_id: id,
      component_type: v(fd, "component_type"),
      old_value: v(fd, "old_value"),
      new_value: v(fd, "new_value"),
      reason: v(fd, "reason"),
      cost: v(fd, "cost"),
      removed_condition: v(fd, "removed_condition"),
      replaced_by: x.user!.id,
    });
    if (error) fail(here, error);
    done(here, "Replacement recorded");
  }

  async function addCart(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail(here, { message: "Admin only" });
    const { error } = await x.sb.from("printer_cartridge_logs").insert({
      asset_id: id,
      old_cartridge_no: v(fd, "old_cartridge_no"),
      new_cartridge_no: v(fd, "new_cartridge_no"),
      cost: v(fd, "cost"),
      remarks: v(fd, "remarks"),
      replaced_by: x.user!.id,
    });
    if (error) fail(here, error);
    done(here, "Cartridge replacement recorded");
  }

  async function addCount(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail(here, { message: "Admin only" });
    const { error } = await x.sb.from("printer_counter_logs").insert({
      asset_id: id,
      page_count: Number(v(fd, "page_count")),
      recorded_by: x.user!.id,
    });
    if (error) fail(here, error);
    done(here, "Page counter saved");
  }

  const serviceRows = (tickets ?? []) as any[];
  const componentRows = (hist ?? []) as any[];
  const transferRows = (trs ?? []) as any[];
  const billRows = (bills ?? []) as any[];
  const cartridgeRows = (cart.data ?? []) as any[];
  const counterRows = (cnt.data ?? []) as any[];

  const Row = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/55">{label}</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink">{value}</p>
    </div>
  );

  const H = ({ eyebrow, title, meta }: { eyebrow: string; title: string; meta?: React.ReactNode }) => (
    <div className="mb-3 flex items-end justify-between gap-3 px-1">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-1 text-[19px] text-forest-950">{title}</h2>
      </div>
      {meta}
    </div>
  );

  return (
    <Shell>
      <Link
        href="/assets"
        className="mb-4 inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-muted transition hover:text-forest-900"
      >
        <Icon name="arrow-left" className="h-3.5 w-3.5" />
        Asset register
      </Link>

      <PageHead
        eyebrow={`Asset dossier · ${catName || "Uncategorised"}`}
        title={asset.asset_code}
        description={[asset.brand, asset.model, asset.name].filter(Boolean).join(" · ") || "Registered campus asset"}
        actions={
          <div className="flex items-center gap-2">
            <a
              href="#report"
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-[11px] font-semibold text-white hover:bg-rose-700"
            >
              <Icon name="alert" className="h-3.5 w-3.5" />
              Report a problem
            </a>
            <Badge v={asset.status} />
            {days != null && (
              <span
                className={
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ring-1 " +
                  (days < 0
                    ? "bg-rose-50 text-rose-700 ring-rose-200/70"
                    : days < 60
                      ? "bg-amber-50 text-amber-800 ring-amber-200/70"
                      : "bg-emerald-50 text-emerald-800 ring-emerald-200/70")
                }
              >
                <Icon name="shield" className="h-3 w-3" />
                {days < 0 ? `Warranty expired ${-days}d ago` : `${days} days warranty`}
              </span>
            )}
          </div>
        }
      />
      <Flash sp={sp} />

      <div className="grid gap-5 lg:grid-cols-[1.6fr_0.9fr]">
        <section className="surface overflow-hidden p-6">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
              <Icon name="assets" className="h-[17px] w-[17px]" />
            </span>
            <div>
              <p className="eyebrow">Identity</p>
              <h2 className="mt-0.5 text-[18px] text-forest-950">Asset details</h2>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
            <Row label="Asset name" value={asset.name ?? "—"} />
            <Row label="Category" value={catName || "—"} />
            <Row label="Serial number" value={asset.serial_number ?? "—"} />
            <Row label="Location" value={locLabel(asset.locations)} />
            <Row label="Purchased" value={asset.purchase_date ?? "—"} />
            <Row label="Purchase cost" value={inr(asset.purchase_cost)} />
            <Row label="Warranty expiry" value={asset.warranty_expiry ?? "—"} />
            <Row label="Registered" value={asset.created_at ? new Date(asset.created_at).toLocaleDateString("en-IN") : "—"} />
          </div>

          {Object.keys(sp2).length > 0 && (
            <div className="mt-6 border-t border-line/80 pt-4">
              <p className="text-[8.5px] font-bold uppercase tracking-[0.14em] text-muted/55">Specifications</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(sp2).map(([k, val]) => (
                  <span key={k} className="rounded-lg border border-line/80 bg-paper/60 px-2.5 py-1.5 text-[10px] text-muted">
                    <b className="font-semibold capitalize text-ink">{k.replace(/_/g, " ")}</b> · {String(val)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="space-y-5">
          <div className="surface flex flex-col items-center p-6 text-center">
            <div className="rounded-2xl border border-line/80 bg-white p-3 shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`QR code for ${asset.asset_code}`} width={148} height={148} className="h-[148px] w-[148px]" />
            </div>
            <p className="mt-3 font-display text-[16px] text-forest-950">Scan to open</p>
            <p className="mt-1 text-[10px] leading-relaxed text-muted">Point a phone camera at this code to open the asset dossier.</p>
            <Link href={`/assets/labels?id=${id}`} className="mt-3 text-[11px] font-semibold text-forest-800 underline underline-offset-4">
              Print this label
            </Link>
          </div>

          <div className="surface p-5">
            <p className="eyebrow">At a glance</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                { label: "Service records", value: serviceRows.length, icon: "wrench" as const },
                { label: "Replacements", value: componentRows.length, icon: "refresh" as const },
                { label: "Transfers", value: transferRows.length, icon: "transfer" as const },
                { label: "Bills", value: billRows.length, icon: "receipt" as const },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-line/70 bg-paper/50 p-3">
                  <Icon name={s.icon} className="h-3.5 w-3.5 text-gold-600" />
                  <p className="mt-2 font-display text-lg leading-none text-forest-950">{s.value}</p>
                  <p className="mt-1 text-[8px] font-bold uppercase tracking-[0.12em] text-muted/60">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Report a problem — open to everyone who is signed in */}
      <div id="report" className="mt-6 scroll-mt-24">
        <H eyebrow="Found an issue?" title="Report a problem with this asset" />
        <form action={report} className="surface grid gap-3 p-5 md:grid-cols-3">
          <textarea name="description" required rows={3} placeholder="What is the problem? (e.g. monitor flickers, system not booting, paper jam)" className={inp + " md:col-span-3"} />
          <select name="priority" defaultValue="medium" className={inp}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <select name="category" defaultValue="" className={inp}>
            <option value="">Type (optional)</option>
            <option>Hardware</option>
            <option>Software</option>
            <option>Network</option>
            <option>Printing</option>
            <option>Other</option>
          </select>
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-rose-700">
            <Icon name="alert" className="h-4 w-4" />
            Send to IT admin
          </button>
        </form>
      </div>

      {/* Service history */}
      <div className="mt-6">
        <H eyebrow="Support" title="Problems & fixes" meta={<span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">{serviceRows.length} records</span>} />
        <div className="surface overflow-hidden">
          <div className="divide-y divide-line/80">
            {serviceRows.map((t) => (
              <Link key={t.id} href={`/tickets/${t.id}`} className="block px-5 py-4 transition hover:bg-paper/60">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-muted/60">#{t.ticket_no}</span>
                  <span className="min-w-0 flex-1 text-[12px] text-ink"><b className="font-semibold">Problem:</b> {t.description}</span>
                  <Badge v={t.status} />
                  <span className="text-[10px] text-muted">{t.complaint_date}</span>
                  <span className="w-20 text-right text-[11px] font-semibold text-forest-900">{t.cost ? inr(t.cost) : "—"}</span>
                  <Icon name="arrow-right" className="h-3.5 w-3.5 text-muted/40" />
                </div>
                <p className="mt-1.5 text-[11.5px] text-emerald-800">
                  <b className="font-semibold">Fix / what was changed:</b>{" "}
                  {t.resolution ? t.resolution : <span className="text-muted">Not resolved yet</span>}
                  {t.completed_on && <span className="text-muted"> · closed {t.completed_on}</span>}
                </p>
              </Link>
            ))}
            {!serviceRows.length && <p className="px-5 py-8 text-center text-[11.5px] text-muted">No service records yet.</p>}
          </div>
        </div>
      </div>

      {/* Component history */}
      <div className="mt-6">
        <H eyebrow="Parts" title="Component replacements" meta={<span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">{componentRows.length} records</span>} />
        <div className="surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left">
                <tr>{["Date", "Component", "Old", "New", "Reason", "Cost", "Removed part"].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {componentRows.map((h) => (
                  <tr key={h.id}>
                    <td className="whitespace-nowrap text-[11px] text-muted">{h.replaced_on}</td>
                    <td className="font-semibold text-forest-800">{h.component_type}</td>
                    <td className="text-[11.5px] text-muted">{h.old_value ?? "—"}</td>
                    <td className="text-[11.5px]">{h.new_value ?? "—"}</td>
                    <td className="text-[11.5px] text-muted">{h.reason ?? "—"}</td>
                    <td className="text-[11.5px]">{inr(h.cost)}</td>
                    <td className="text-[11.5px] text-muted">{h.removed_condition ?? "—"}</td>
                  </tr>
                ))}
                {!componentRows.length && (
                  <tr><td colSpan={7} className="py-8 text-center text-[11.5px] text-muted">No replacements recorded.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {c.isAdmin && (
            <details className="border-t border-line/80">
              <summary className="cursor-pointer px-5 py-3.5 text-[11px] font-semibold text-forest-900">
                Record a replacement
              </summary>
              <form action={addHist} className="grid grid-cols-2 gap-2.5 border-t border-line/80 p-5 md:grid-cols-4">
                <input name="component_type" required placeholder="Component * (RAM)" className={inp} />
                <input name="old_value" placeholder="Old (4 GB)" className={inp} />
                <input name="new_value" placeholder="New (8 GB)" className={inp} />
                <input name="cost" type="number" step="0.01" placeholder="Cost ₹" className={inp} />
                <input name="reason" placeholder="Reason" className={inp} />
                <input name="removed_condition" placeholder="Removed part condition" className={inp} />
                <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 md:col-span-2">
                  <Icon name="plus" className="h-4 w-4" />
                  Record replacement
                </button>
              </form>
            </details>
          )}
        </div>
      </div>

      {isPrinter && (
        <>
          <div className="mt-6 grid gap-5 xl:grid-cols-2">
            <div>
              <H eyebrow="Consumables" title="Cartridge history" meta={<span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">{cartridgeRows.length} changes</span>} />
              <div className="surface overflow-hidden">
                <div className="divide-y divide-line/80">
                  {cartridgeRows.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-[11.5px]">
                      <span className="text-muted">{r.replaced_on}</span>
                      <span>{r.old_cartridge_no ?? "—"} <span className="mx-1 text-gold-600">→</span> <b className="font-semibold text-forest-900">{r.new_cartridge_no ?? "—"}</b></span>
                      <span className="text-muted">{r.remarks ?? ""}</span>
                      <span className="font-semibold text-forest-900">{inr(r.cost)}</span>
                    </div>
                  ))}
                  {!cartridgeRows.length && <p className="px-5 py-8 text-center text-[11.5px] text-muted">No cartridge changes recorded.</p>}
                </div>
                {c.isAdmin && (
                  <details className="border-t border-line/80">
                    <summary className="cursor-pointer px-5 py-3.5 text-[11px] font-semibold text-forest-900">Record a cartridge change</summary>
                    <form action={addCart} className="grid grid-cols-2 gap-2.5 border-t border-line/80 p-5">
                      <input name="old_cartridge_no" placeholder="Old cartridge no." className={inp} />
                      <input name="new_cartridge_no" placeholder="New cartridge no." className={inp} />
                      <input name="cost" type="number" step="0.01" placeholder="Cost ₹" className={inp} />
                      <input name="remarks" placeholder="Remarks" className={inp} />
                      <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 col-span-2">
                        <Icon name="plus" className="h-4 w-4" />
                        Record change
                      </button>
                    </form>
                  </details>
                )}
              </div>
            </div>

            <div>
              <H eyebrow="Usage" title="Page counter" meta={<span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">Latest 10</span>} />
              <div className="surface overflow-hidden">
                <div className="divide-y divide-line/80">
                  {counterRows.map((r) => (
                    <div key={r.id} className="flex items-center justify-between px-5 py-3.5 text-[11.5px]">
                      <span className="text-muted">{r.recorded_on}</span>
                      <b className="font-display text-base text-forest-950">{Number(r.page_count).toLocaleString("en-IN")} pages</b>
                    </div>
                  ))}
                  {!counterRows.length && <p className="px-5 py-8 text-center text-[11.5px] text-muted">No readings yet.</p>}
                </div>
                {c.isAdmin && (
                  <form action={addCount} className="flex flex-wrap gap-2 border-t border-line/80 p-4">
                    <input name="page_count" type="number" required placeholder="Current page count" className={inp + " max-w-[200px]"} />
                    <button className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
                      <Icon name="check" className="h-4 w-4" />
                      Save reading
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Transfers */}
      <div className="mt-6">
        <H eyebrow="Movement" title="Transfer history" meta={<span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">{transferRows.length} moves</span>} />
        <div className="surface overflow-hidden">
          <div className="divide-y divide-line/80">
            {transferRows.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-[11.5px]">
                <span className="text-muted">{t.transfer_date}</span>
                <span>{L.get(t.from_location_id) ?? "—"}</span>
                <Icon name="arrow-right" className="h-3 w-3 text-gold-600" />
                <b className="font-semibold text-forest-900">{L.get(t.to_location_id)}</b>
                {t.reason && <span className="text-muted">· {t.reason}</span>}
              </div>
            ))}
            {!transferRows.length && <p className="px-5 py-8 text-center text-[11.5px] text-muted">Never transferred.</p>}
          </div>
        </div>
      </div>

      {/* Bills */}
      <div className="mt-6">
        <H eyebrow="Documents" title="Bills for this asset" meta={<span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">{billRows.length} documents</span>} />
        <div className="surface overflow-hidden">
          <BillsTable bills={billRows} />
        </div>
        <div className="mt-5">
          <BillUploader
            assets={[{ id, label: asset.asset_code }]}
            locations={((locs ?? []) as any[]).map((x) => ({ id: x.id, label: locLabel(x) }))}
            defaultAssetId={id}
            defaultLocationId={asset.location_id ?? ""}
          />
        </div>
      </div>
    </Shell>
  );
}
