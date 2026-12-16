import Shell from "@/components/Shell";
import Flash from "@/components/Flash";
import { ctx } from "@/lib/auth";
import { fail, done } from "@/lib/flash";
import { adminClient } from "@/lib/supabase/admin";
import { inp, PageHead, Denied, label } from "@/lib/ui";
import { Icon } from "@/components/Icon";

const ROLES = [
  ["system_admin", "System Admin"],
  ["principal", "Principal"],
  ["hod", "HOD"],
  ["lab_incharge", "Lab In-charge"],
];

const initials = (s: string) =>
  s
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase())
    .join("") || "?";

export default async function Users({ searchParams }: { searchParams: Promise<any> }) {
  const sp = await searchParams;
  const c = await ctx();
  if (!c.isAdmin) return <Shell><Denied /></Shell>;
  const sb = c.sb;
  const [{ data: profs }, { data: roles }, { data: depts }] = await Promise.all([
    sb.from("profiles").select("id,full_name,email,department_id").order("email"),
    sb.from("user_roles").select("user_id,role"),
    sb.from("departments").select("id,name").order("name"),
  ]);
  const roleOf = (id: string) => ((roles ?? []) as any[]).filter((r) => r.user_id === id).map((r) => r.role);

  async function create(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/users", { message: "Admin only" });
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY)
      fail("/users", { message: "SUPABASE_SERVICE_ROLE_KEY missing in .env.local / Vercel settings" });
    const v = (k: string) => String(fd.get(k) ?? "").trim();
    if (!v("email") || v("password").length < 8)
      fail("/users", { message: "Email and password (min 8 characters) required" });
    const adm = adminClient();
    const { data, error } = await adm.auth.admin.createUser({
      email: v("email"),
      password: v("password"),
      email_confirm: true,
      user_metadata: { full_name: v("name") },
    });
    if (error || !data.user) fail("/users", error ?? { message: "Could not create user" });
    await adm.from("profiles").upsert({
      id: data.user!.id,
      email: v("email"),
      full_name: v("name") || null,
      department_id: v("department_id") || null,
    });
    const { error: e2 } = await adm.from("user_roles").insert({ user_id: data.user!.id, role: v("role") });
    if (e2) fail("/users", e2);
    done("/users", `User ${v("email")} created`);
  }

  async function save(fd: FormData) {
    "use server";
    const x = await ctx();
    if (!x.isAdmin) fail("/users", { message: "Admin only" });
    const uid = String(fd.get("user_id"));
    const role = String(fd.get("role"));
    const dept = String(fd.get("department_id") ?? "");
    if (uid === x.user!.id && role !== "system_admin") fail("/users", { message: "You cannot remove your own admin role" });
    await x.sb.from("user_roles").delete().eq("user_id", uid);
    const { error } = await x.sb.from("user_roles").insert({ user_id: uid, role });
    if (error) fail("/users", error);
    await x.sb.from("profiles").update({ department_id: dept || null, full_name: String(fd.get("name") ?? "") || null }).eq("id", uid);
    done("/users", "User updated");
  }

  const dOpts = ((depts ?? []) as any[]).map((d) => (
    <option key={d.id} value={d.id}>{d.name}</option>
  ));
  const people = (profs ?? []) as any[];

  return (
    <Shell>
      <PageHead
        eyebrow="Administration"
        title="User management"
        description="Invite the people who keep the campus running, and set their access with care."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="users" className="h-3 w-3" />
            {people.length} account{people.length === 1 ? "" : "s"}
          </span>
        }
      />
      <Flash sp={sp} />

      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        <form action={create} className="surface h-fit overflow-hidden">
          <div className="flex items-center gap-3 border-b border-line/80 px-5 py-4">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gold-50 text-gold-600 ring-1 ring-gold-200/60">
              <Icon name="user" className="h-4 w-4" />
            </span>
            <div>
              <p className="eyebrow">Invitation</p>
              <h2 className="mt-0.5 text-[17px] text-forest-950">Create a user</h2>
            </div>
          </div>
          <div className="space-y-3.5 p-5">
            <div>
              <label className={label} htmlFor="new-name">Full name</label>
              <input id="new-name" name="name" placeholder="e.g. Dr. A. Raman" className={inp} />
            </div>
            <div>
              <label className={label} htmlFor="new-email">College email</label>
              <input id="new-email" name="email" type="email" required placeholder="name@tec.edu.in" className={inp} />
            </div>
            <div>
              <label className={label} htmlFor="new-password">Temporary password</label>
              <input id="new-password" name="password" type="password" required placeholder="Minimum 8 characters" className={inp} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={label} htmlFor="new-role">Role</label>
                <select id="new-role" name="role" className={inp}>
                  {ROLES.map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="new-dept">Department</label>
                <select id="new-dept" name="department_id" className={inp}>
                  <option value="">None</option>
                  {dOpts}
                </select>
              </div>
            </div>
            <button className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950">
              <Icon name="plus" className="h-4 w-4" />
              Create account
            </button>
            <p className="text-center text-[9px] uppercase tracking-[0.12em] text-muted/55">
              An email confirmation is applied automatically
            </p>
          </div>
        </form>

        <section className="surface overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line/80 px-5 py-4">
            <div>
              <p className="eyebrow">Directory</p>
              <h2 className="mt-0.5 text-[17px] text-forest-950">Campus team</h2>
            </div>
            <span className="hidden text-[9px] font-bold uppercase tracking-[0.14em] text-muted/50 sm:block">
              Role · department · name
            </span>
          </div>
          <div className="divide-y divide-line/80">
            {people.map((p) => (
              <form key={p.id} action={save} className="grid grid-cols-1 gap-3 px-5 py-4 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-center">
                <input type="hidden" name="user_id" value={p.id} />
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-forest-50 text-[10px] font-bold text-forest-800 ring-1 ring-forest-100">
                    {initials(p.full_name || p.email)}
                  </span>
                  <div className="min-w-0">
                    <input name="name" defaultValue={p.full_name ?? ""} placeholder="Full name" className="w-full truncate border-0 bg-transparent p-0 text-[12px] font-semibold text-ink outline-none ring-0 placeholder:text-muted/50 focus:ring-0" />
                    <p className="mt-0.5 truncate text-[10px] text-muted">{p.email}</p>
                  </div>
                </div>
                <select name="role" defaultValue={roleOf(p.id)[0] ?? "lab_incharge"} className={inp + " py-2 text-[11.5px]"}>
                  {ROLES.map(([k, l]) => (
                    <option key={k} value={k}>{l}</option>
                  ))}
                </select>
                <select name="department_id" defaultValue={p.department_id ?? ""} className={inp + " py-2 text-[11.5px]"}>
                  <option value="">No department</option>
                  {dOpts}
                </select>
                <button className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-white/70 px-3.5 py-2 text-[10.5px] font-semibold text-forest-800 transition hover:border-forest-200 hover:bg-white hover:shadow-sm">
                  <Icon name="check" className="h-3.5 w-3.5" />
                  Save
                </button>
              </form>
            ))}
            {!people.length && (
              <p className="px-5 py-10 text-center text-sm text-muted">No accounts yet. Create the first one on the left.</p>
            )}
          </div>
        </section>
      </div>
    </Shell>
  );
}
