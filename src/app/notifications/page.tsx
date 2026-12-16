import Shell from "@/components/Shell";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ctx } from "@/lib/auth";
import { PageHead, btn2 } from "@/lib/ui";
import { Icon } from "@/components/Icon";

export default async function Notifications() {
  const c = await ctx();
  const { data } = await c.sb
    .from("notifications")
    .select("id,message,link,read,created_at")
    .eq("user_id", c.user!.id)
    .order("created_at", { ascending: false })
    .limit(100);

  async function readAll() {
    "use server";
    const x = await ctx();
    await x.sb.from("notifications").update({ read: true }).eq("user_id", x.user!.id).eq("read", false);
    redirect("/notifications");
  }

  const rows = (data ?? []) as any[];
  const unread = rows.filter((n) => !n.read).length;

  return (
    <Shell>
      <PageHead
        eyebrow="Inbox"
        title="Notifications"
        description="Approvals, ticket updates and quiet system notes — all in one place."
        actions={
          <form action={readAll}>
            <button className={btn2 + " disabled:opacity-40"} disabled={!unread}>
              <Icon name="check" className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </form>
        }
      />

      <div className="surface mx-auto max-w-3xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/80 px-5 py-4">
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted/60">Latest</p>
          <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-gold-600">
            {unread ? `${unread} unread` : "All caught up"}
          </p>
        </div>
        <div className="divide-y divide-line/80">
          {rows.map((n) => (
            <div
              key={n.id}
              className={
                "flex items-start gap-3 px-5 py-4 transition hover:bg-paper/60 " +
                (n.read ? "text-muted" : "bg-gold-50/30")
              }
            >
              <span
                className={
                  "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-1 " +
                  (n.read
                    ? "bg-white text-muted/60 ring-line"
                    : "bg-forest-900 text-ivory ring-forest-800 shadow-sm")
                }
              >
                <Icon name={n.read ? "bell" : "sparkles"} className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                {n.link ? (
                  <Link href={n.link} className={"text-[12.5px] leading-relaxed hover:text-forest-900 hover:underline " + (n.read ? "" : "font-semibold text-ink")}>
                    {n.message}
                  </Link>
                ) : (
                  <p className={"text-[12.5px] leading-relaxed " + (n.read ? "" : "font-semibold text-ink")}>{n.message}</p>
                )}
                <p className="mt-1.5 flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.1em] text-muted/55">
                  <Icon name="clock" className="h-3 w-3" />
                  {new Date(n.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                </p>
              </div>
              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-gold-500" />}
            </div>
          ))}
          {!rows.length && (
            <div className="px-5 py-16 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-forest-50 text-forest-700 ring-1 ring-forest-100">
                <Icon name="bell" className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-forest-950">Nothing new</p>
              <p className="mt-1 text-[11.5px] text-muted">We will let you know when something needs your attention.</p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
