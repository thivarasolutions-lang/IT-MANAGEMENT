import Shell from "@/components/Shell";
import Link from "next/link";
import { ctx } from "@/lib/auth";
import { fail } from "@/lib/flash";
import { revalidatePath } from "next/cache";
import { locLabel } from "@/lib/util";
import { Badge, PageHead, inp } from "@/lib/ui";
import { Icon } from "@/components/Icon";

const PER = 50;

export default async function Assets({ searchParams }: { searchParams: Promise<{ cat?: string; q?: string; page?: string }> }) {
  const { cat = "", q = "", page: pg = "1" } = await searchParams;
  const page = Math.max(1, parseInt(pg) || 1);
  const c = await ctx();
  const sb = c.sb;
  const clean = q.replace(/[,()%]/g, " ").trim();
  // Category is filtered inside the same query (no extra round-trip to look the category up first).
  const catSel = cat ? "asset_categories!inner(name)" : "asset_categories(name)";
  const filtered = (select: string, opts?: any) => {
    let x: any = sb.from("assets").select(select, opts);
    if (cat) x = x.eq("asset_categories.name", cat);
    if (clean) x = x.or(`asset_code.ilike.%${clean}%,name.ilike.%${clean}%,serial_number.ilike.%${clean}%`);
    return x;
  };

  // Everything runs at the same time: one round-trip instead of three in a row.
  const [{ data: catData }, locRes, main, okRes, badRes] = await Promise.all([
    sb.from("asset_categories").select("id,name"),
    c.isAdmin ? sb.from("locations").select("id,lab_name,room_number,buildings(name)") : Promise.resolve({ data: [] as any[] }),
    filtered(`id,asset_code,name,brand,model,status,warranty_expiry,${catSel},locations(lab_name,room_number,buildings(name))`, { count: "exact" })
      .order("created_at", { ascending: false })
      .range((page - 1) * PER, page * PER - 1),
    filtered(`id,${catSel}`, { count: "exact", head: true }).eq("status", "working"),
    filtered(`id,${catSel}`, { count: "exact", head: true }).in("status", ["faulty", "under_maintenance"]),
  ]);
  const cats = (catData ?? []) as any[];
  const locs = ((locRes as any).data ?? []) as any[];
  const assets = ((main as any).data ?? []) as any[];
  const total: number = (main as any).count ?? assets.length;
  const pages = Math.max(1, Math.ceil(total / PER));
  const pageHref = (n: number) => {
    const u = new URLSearchParams();
    if (cat) u.set("cat", cat);
    if (q) u.set("q", q);
    if (n > 1) u.set("page", String(n));
    const qs = u.toString();
    return "/assets" + (qs ? "?" + qs : "");
  };

  async function add(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/assets", { message: "Only the system admin can add assets" });
    const s = x.sb;
    const v = (k: string) => String(fd.get(k) ?? "").trim() || null;
    const { error } = await s.from("assets").insert({
      asset_code: v("asset_code"),
      category_id: v("category_id"),
      name: v("name"),
      brand: v("brand"),
      model: v("model"),
      serial_number: v("serial_number"),
      location_id: v("location_id"),
      purchase_date: v("purchase_date"),
      purchase_cost: v("purchase_cost"),
      warranty_expiry: v("warranty_expiry"),
    });
    if (error) fail("/assets", error);
    revalidatePath("/assets");
  }

  const working: number = (okRes as any).count ?? 0;
  const attention: number = (badRes as any).count ?? 0;

  return (
    <Shell>
      <PageHead
        eyebrow="Estate register"
        title={cat ? `${cat} assets` : "Asset register"}
        description="A living record of every device on campus — location, condition, warranty and history."
        actions={
          <>
            <Link
              href={`/assets/labels${cat ? `?cat=${encodeURIComponent(cat)}` : ""}`}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/70 px-4 py-2.5 text-[11.5px] font-semibold text-forest-900 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft"
            >
              <Icon name="search" className="h-4 w-4" />
              QR labels
            </Link>
            {c.isAdmin && (
              <Link
                href="/import"
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/70 px-4 py-2.5 text-[11.5px] font-semibold text-forest-900 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft"
              >
                <Icon name="upload" className="h-4 w-4" />
                Import
              </Link>
            )}
            <a
              href="/api/export"
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-white/70 px-4 py-2.5 text-[11.5px] font-semibold text-forest-900 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft"
            >
              <Icon name="download" className="h-4 w-4" />
              Export
            </a>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "In this view", value: total, tone: "text-forest-950" },
          { label: "Working", value: working, tone: "text-emerald-700" },
          { label: "Needs attention", value: attention, tone: "text-rose-600" },
          { label: "Showing", value: cat || "All categories", tone: "text-forest-700 text-sm" },
        ].map((s) => (
          <div key={s.label} className="surface px-4 py-3">
            <p className="text-[8.5px] font-bold uppercase tracking-[0.16em] text-muted/70">{s.label}</p>
            <p className={"mt-1.5 font-display text-xl leading-none " + s.tone}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="surface mb-5 p-4">
        <form key={`${cat}|${q}`} className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[210px] flex-1 md:max-w-sm">
            <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/60" />
            <input name="q" defaultValue={q} placeholder="Search ID, name or serial…" className={inp + " pl-10"} />
          </div>
          <select name="cat" defaultValue={cat} className={inp + " !w-auto min-w-[150px]"}>
            <option value="">All categories</option>
            {cats.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
          <button className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
            <Icon name="filter" className="h-3.5 w-3.5" />
            Filter
          </button>
          {(q || cat) && (
            <a href="/assets" className="text-[11px] font-medium text-muted underline decoration-line underline-offset-4 hover:text-forest-800">
              Reset
            </a>
          )}
        </form>
      </div>

      {c.isAdmin && (
      <details className="surface mb-5 overflow-hidden">
        <summary className="flex cursor-pointer items-center gap-3 px-5 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
            <Icon name="plus" className="h-4 w-4" />
          </span>
          <span className="text-[12.5px] font-semibold text-forest-950">Add a single asset</span>
          <span className="ml-auto hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
            Manual entry
          </span>
        </summary>
        <form action={add} className="grid grid-cols-1 gap-3 border-t border-line/80 p-5 md:grid-cols-3">
          <input name="asset_code" required placeholder="Asset ID * (LAB2-RTR-001)" className={inp} />
          <select name="category_id" required className={inp}>
            <option value="">Category *</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input name="name" placeholder="Name" className={inp} />
          <input name="brand" placeholder="Brand" className={inp} />
          <input name="model" placeholder="Model" className={inp} />
          <input name="serial_number" placeholder="Serial number" className={inp} />
          <select name="location_id" className={inp}>
            <option value="">Location</option>
            {locs.map((l) => (
              <option key={l.id} value={l.id}>{locLabel(l)}</option>
            ))}
          </select>
          <input name="purchase_date" type="date" className={inp} title="Purchase date" />
          <input name="warranty_expiry" type="date" className={inp} title="Warranty expiry" />
          <input name="purchase_cost" type="number" placeholder="Purchase cost ₹" className={inp} />
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 md:col-span-2">
            <Icon name="plus" className="h-4 w-4" />
            Add to register
          </button>
        </form>
      </details>
      )}

      <div className="surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>
                {["Asset ID", "Name", "Category", "Brand / Model", "Location", "Status", "Warranty"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assets.map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link prefetch={false} href={`/assets/${a.id}`} className="inline-flex items-center gap-1.5 font-semibold text-forest-800 transition hover:text-forest-950">
                      {a.asset_code}
                      <Icon name="arrow-right" className="h-3 w-3 opacity-0 transition group-hover:opacity-100" />
                    </Link>
                  </td>
                  <td className="text-[12px]">{a.name ?? "—"}</td>
                  <td className="text-[11.5px] text-muted">{(Array.isArray(a.asset_categories) ? a.asset_categories[0] : a.asset_categories)?.name ?? "—"}</td>
                  <td className="text-[11.5px] text-muted">{[a.brand, a.model].filter(Boolean).join(" ") || "—"}</td>
                  <td className="max-w-[200px] truncate text-[11.5px] text-muted">{locLabel(a.locations)}</td>
                  <td><Badge v={a.status} /></td>
                  <td className="whitespace-nowrap text-[11.5px] text-muted">{a.warranty_expiry ?? "—"}</td>
                </tr>
              ))}
              {!assets.length && (
                <tr>
                  <td colSpan={7}>
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                        <Icon name="assets" className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-forest-950">No assets found</p>
                      <p className="mt-1 text-[11.5px] text-muted">Try a different search, or add the first asset to the register.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-line/80 px-5 py-3 text-[11.5px] text-muted">
            <span>Page {page} of {pages} · {total} assets</span>
            <span className="flex gap-2">
              {page > 1 && <Link href={pageHref(page - 1)} className="rounded-lg border border-line px-3 py-1.5 font-semibold text-forest-900 hover:bg-white">← Previous</Link>}
              {page < pages && <Link href={pageHref(page + 1)} className="rounded-lg border border-line px-3 py-1.5 font-semibold text-forest-900 hover:bg-white">Next →</Link>}
            </span>
          </div>
        )}
      </div>
    </Shell>
  );
}
