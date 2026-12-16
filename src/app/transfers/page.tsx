import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import { ctx } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { inp, PageHead } from "@/lib/ui";
import { locLabel, one } from "@/lib/util";
import { Icon } from "@/components/Icon";

export default async function Transfers({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const c = await ctx();
  const sb = c.sb;
  const [{ data: assets }, { data: locs }, { data: tr }] = await Promise.all([
    sb.from("assets").select("id,asset_code,name,location_id").order("asset_code").limit(1000),
    sb.from("locations").select("id,lab_name,room_number,buildings(name)"),
    sb.from("asset_transfers").select("id,from_location_id,to_location_id,reason,transfer_date,assets(asset_code)").order("created_at", { ascending: false }).limit(100),
  ]);
  const L = new Map(((locs ?? []) as any[]).map((l) => [l.id, locLabel(l)]));

  async function move(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/transfers", { message: "Admin only" });
    const aid = String(fd.get("asset_id") ?? "");
    const to = String(fd.get("to_location_id") ?? "");
    if (!aid || !to) fail("/transfers", { message: "Select asset and new location" });
    const { data: a } = await x.sb.from("assets").select("location_id").eq("id", aid).single();
    const from = (a as any)?.location_id ?? null;
    if (from === to) fail("/transfers", { message: "Asset is already in that location" });
    const { error } = await x.sb.from("asset_transfers").insert({
      asset_id: aid,
      from_location_id: from,
      to_location_id: to,
      reason: String(fd.get("reason") ?? "") || null,
      requested_by: x.user!.id,
      approved_by: x.user!.id,
    });
    if (error) fail("/transfers", error);
    done("/transfers", "Asset transferred. Location updated and history saved.");
  }

  const rows = (tr ?? []) as any[];

  return (
    <Shell>
      <PageHead
        eyebrow="Estate"
        title="Asset transfers"
        description="Move equipment between labs and rooms with a complete, auditable trail."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="transfer" className="h-3 w-3" />
            {rows.length} transfer{rows.length === 1 ? "" : "s"}
          </span>
        }
      />
      <Flash sp={sp} />

      {c.isAdmin && (
        <form action={move} className="surface mb-5 grid grid-cols-1 gap-3 p-5 md:grid-cols-4 md:items-end">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Asset *</label>
            <select name="asset_id" required className={inp}>
              <option value="">Choose an asset</option>
              {((assets ?? []) as any[]).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.asset_code} — now: {L.get(a.location_id) ?? "no location"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Move to *</label>
            <select name="to_location_id" required className={inp}>
              <option value="">New location</option>
              {((locs ?? []) as any[]).map((l) => (
                <option key={l.id} value={l.id}>{locLabel(l)}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Reason</label>
            <input name="reason" placeholder="e.g. Lab renovation" className={inp} />
          </div>
          <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
            <Icon name="transfer" className="h-4 w-4" />
            Transfer asset
          </button>
        </form>
      )}

      <div className="surface overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
          <div>
            <p className="eyebrow">History</p>
            <h2 className="mt-0.5 text-[17px] text-forest-950">Movement log</h2>
          </div>
          <span className="hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
            Newest first
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left">
              <tr>{["Date", "Asset", "From", "To", "Reason"].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className="whitespace-nowrap text-[11.5px] text-muted">{t.transfer_date}</td>
                  <td className="font-semibold text-forest-800">{one(t.assets)?.asset_code}</td>
                  <td className="text-[11.5px] text-muted">{L.get(t.from_location_id) ?? "—"}</td>
                  <td className="text-[11.5px]">{L.get(t.to_location_id)}</td>
                  <td className="text-[11.5px] text-muted">{t.reason ?? "—"}</td>
                </tr>
              ))}
              {!rows.length && (
                <tr>
                  <td colSpan={5}>
                    <div className="flex flex-col items-center justify-center py-14 text-center">
                      <span className="grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                        <Icon name="transfer" className="h-5 w-5" />
                      </span>
                      <p className="mt-3 text-sm font-semibold text-forest-950">No transfers yet</p>
                      <p className="mt-1 text-[11.5px] text-muted">Asset movements will be recorded here with their full history.</p>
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
