import Sidebar from "./Sidebar";
import AppHeader from "./AppHeader";
import PageTransition from "./PageTransition";
import { ctx } from "@/lib/auth";
import { loadNav } from "@/lib/navconfig";
import { filterNav, resolveNav } from "@/lib/nav";

export default async function Shell({ children }: { children: React.ReactNode }) {
  const c = await ctx();
  let all: Awaited<ReturnType<typeof loadNav>>;
  let unread = 0;
  if (c.boot) {
    all = resolveNav(c.boot.nav);
    unread = c.boot.unread;
  } else {
    [all, unread] = await Promise.all([
      loadNav(c.sb),
      c.user
        ? c.sb
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("user_id", c.user.id)
            .eq("read", false)
            .then((r: any) => r.count ?? 0)
        : Promise.resolve(0),
    ]);
  }
  const groups = filterNav(all, c.roles);
  const titleGroups = filterNav(all, c.roles, false);
  const name = c.profile?.full_name || c.user?.email || "Campus IT";

  return (
    <div className="flex min-h-screen">
      <Sidebar groups={groups} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          name={name}
          email={c.user?.email ?? ""}
          roles={c.roles}
          unread={unread}
          groups={groups}
          titleGroups={titleGroups}
        />
        <main className="app-main flex-1 px-4 py-6 md:px-8 md:py-9">
          <div className="mx-auto w-full max-w-[1400px]">
            <PageTransition>{children}</PageTransition>
            <footer className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-line/70 pt-6 text-[10px] uppercase tracking-[0.18em] text-muted/60 sm:flex-row">
              <p>© {new Date().getFullYear()} Thangavelu Engineering College</p>
              <p className="flex items-center gap-2">
                <span className="h-px w-6 bg-gold-500/50" />
                Faith · Peace · Wisdom
                <span className="h-px w-6 bg-gold-500/50" />
              </p>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
