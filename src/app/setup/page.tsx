import Shell from "@/components/Shell";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { locLabel } from "@/lib/util";
import { PageHead, inp } from "@/lib/ui";
import { Icon } from "@/components/Icon";

export default async function Setup() {
  const sb = await createClient();
  const { data: locs } = await sb
    .from("locations")
    .select("id,floor,lab_name,room_number,buildings(name),departments(name)");

  async function add(fd: FormData) {
    "use server";
    const s = await createClient();
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    let c: any = (await s.from("colleges").select("id").limit(1).maybeSingle()).data;
    if (!c) c = (await s.from("colleges").insert({ name: v("college") || "My College" }).select("id").single()).data;
    let b: any = (await s.from("buildings").select("id").eq("college_id", c.id).eq("name", v("building")).maybeSingle()).data;
    if (!b) b = (await s.from("buildings").insert({ college_id: c.id, name: v("building") }).select("id").single()).data;
    let d: any = null;
    if (v("dept")) {
      d = (await s.from("departments").select("id").eq("college_id", c.id).eq("name", v("dept")).maybeSingle()).data;
      if (!d) d = (await s.from("departments").insert({ college_id: c.id, name: v("dept") }).select("id").single()).data;
    }
    await s.from("locations").insert({
      building_id: b.id,
      department_id: d?.id ?? null,
      floor: v("floor") || null,
      lab_name: v("lab") || null,
      room_number: v("room") || null,
    });
    revalidatePath("/setup");
  }

  const list = (locs ?? []) as any[];

  return (
    <Shell>
      <PageHead
        eyebrow="Estate"
        title="College setup"
        description="Define the buildings, departments and rooms that make up the campus map."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="building" className="h-3 w-3" />
            {list.length} location{list.length === 1 ? "" : "s"}
          </span>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[1fr_1.1fr]">
        <form action={add} className="surface h-fit overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line/80 px-5 py-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
              <Icon name="building" className="h-4 w-4" />
            </span>
            <div>
              <p className="eyebrow">Campus map</p>
              <h2 className="mt-0.5 text-[17px] text-forest-950">Add a location</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">College name</label>
              <input name="college" placeholder="Thangavelu Engineering College (first time only)" className={inp} />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Building *</label>
              <input name="building" required placeholder="e.g. Main Block" className={inp} />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Department</label>
              <input name="dept" placeholder="e.g. Computer Science" className={inp} />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Floor</label>
              <input name="floor" placeholder="e.g. 2" className={inp} />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Lab name</label>
              <input name="lab" placeholder="e.g. Lab 2" className={inp} />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Room number</label>
              <input name="room" placeholder="e.g. 204" className={inp} />
            </div>
            <div className="flex items-end">
              <button className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
                <Icon name="plus" className="h-4 w-4" />
                Add location
              </button>
            </div>
          </div>
        </form>

        <section className="surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
            <div>
              <p className="eyebrow">Directory</p>
              <h2 className="mt-0.5 text-[17px] text-forest-950">Campus locations</h2>
            </div>
            <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50">Building · room</span>
          </div>
          <div className="max-h-[560px] divide-y divide-line/80 overflow-y-auto">
            {list.map((l) => (
              <div key={l.id} className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-paper/60">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-paper text-forest-700 ring-1 ring-line/80">
                  <Icon name="building" className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-semibold text-ink">{locLabel(l)}</p>
                  <p className="mt-0.5 text-[10px] text-muted">
                    {(Array.isArray(l.departments) ? l.departments[0] : l.departments)?.name ?? "No department"}
                  </p>
                </div>
                <span className="rounded-full border border-line bg-white/70 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-muted">
                  Floor {l.floor ?? "—"}
                </span>
              </div>
            ))}
            {!list.length && (
              <div className="px-5 py-14 text-center">
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                  <Icon name="building" className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-forest-950">No locations yet</p>
                <p className="mt-1 text-[11.5px] text-muted">Add the first building to begin mapping the campus.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </Shell>
  );
}
