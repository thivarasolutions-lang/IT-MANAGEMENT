"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { Seal } from "./Brand";
import { activeItemId, hrefOf, sectionFor, type NavGroup } from "@/lib/nav";
import { signOut } from "@/app/actions";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "CI";
  return (parts[0][0] + (parts[1]?.[0] ?? parts[0][1] ?? "")).toUpperCase();
}

export default function AppHeader({
  name,
  email,
  roles,
  unread,
  groups,
  titleGroups,
}: {
  name: string;
  email: string;
  roles: string[];
  unread: number;
  groups: NavGroup[];
  titleGroups: NavGroup[];
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const section = sectionFor(titleGroups, pathname, params);
  const activeId = activeItemId(groups, pathname, params);
  const role = (roles[0] ?? "no role").replace(/_/g, " ");

  useEffect(() => setOpen(false), [pathname, params]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q) router.push(`/assets?q=${encodeURIComponent(q)}`);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
        <div className="flex h-[76px] items-center gap-3 px-4 md:px-8">
          <button
            onClick={() => setOpen(true)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white/70 text-forest-900 transition hover:bg-white md:hidden"
            aria-label="Open navigation"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="hidden items-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.22em] text-muted/80 sm:flex">
              Thangavelu Engineering College
              <span className="h-0.5 w-0.5 rounded-full bg-gold-500" />
              {section.group}
            </p>
            <div className="mt-1 flex items-center gap-2 sm:mt-0.5">
              <h2 className="truncate font-display text-[17px] font-medium tracking-[-0.01em] text-ink">
                {section.title}
              </h2>
              <span className="hidden h-1 w-1 rounded-full bg-line sm:block" />
              <p className="hidden truncate text-[11px] text-muted sm:block">Campus IT Manager</p>
            </div>
          </div>

          <form onSubmit={search} className="relative hidden lg:block">
            <Icon
              name="search"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted/70"
            />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search assets, serials…"
              aria-label="Search assets"
              className="w-[240px] rounded-full border border-line/90 bg-white/70 py-2.5 pl-10 pr-14 text-[12.5px] text-ink outline-none transition-all duration-150 ease-silk placeholder:text-muted/60 focus:w-[300px] focus:border-forest-300 focus:bg-white focus:shadow-[0_14px_34px_-22px_rgba(7,59,42,.5)]"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-line bg-paper px-1.5 py-0.5 text-[9px] font-semibold text-muted/80">
              ⌘K
            </kbd>
          </form>

          <div className="flex items-center gap-2">
            <Link
              href="/notifications"
              className="group relative grid h-10 w-10 place-items-center rounded-xl border border-line/80 bg-white/60 text-forest-900 transition-all duration-150 hover:-translate-y-0.5 hover:bg-white hover:shadow-soft"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            >
              <Icon name="bell" className="h-[18px] w-[18px]" />
              {unread > 0 && (
                <>
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-plum-500" />
                  <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-plum-600 px-1 text-[9px] font-bold leading-[17px] text-white ring-2 ring-paper">
                    {unread > 99 ? "99+" : unread}
                  </span>
                </>
              )}
            </Link>

            <span className="mx-1 hidden h-8 w-px bg-line sm:block" />

            <div className="flex items-center gap-2.5">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-forest-900 text-[11px] font-bold tracking-wide text-ivory ring-2 ring-white/60">
                {initials(name || email)}
              </div>
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-[150px] truncate text-[12px] font-semibold leading-tight text-ink">
                  {name || email}
                </p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted/80">
                  {role}
                </p>
              </div>
            </div>

            <form action={signOut}>
              <button
                className="hidden h-10 w-10 place-items-center rounded-xl border border-transparent text-muted transition hover:border-line hover:bg-white hover:text-forest-900 sm:grid"
                title="Sign out"
                aria-label="Sign out"
              >
                <Icon name="logout" className="h-[18px] w-[18px]" />
              </button>
            </form>
          </div>
        </div>
        <div className="h-px w-full bg-gradient-to-r from-transparent via-gold-500/25 to-transparent" />
      </header>

      {/* Mobile drawer */}
      <div
        className={
          "fixed inset-0 z-50 md:hidden " + (open ? "pointer-events-auto" : "pointer-events-none")
        }
        aria-hidden={!open}
      >
        <div
          onClick={() => setOpen(false)}
          className={
            "absolute inset-0 bg-forest-950/55 backdrop-blur-sm transition-opacity duration-150 " +
            (open ? "opacity-100" : "opacity-0")
          }
        />
        <aside
          className={
            "absolute inset-y-0 left-0 flex w-[86%] max-w-[340px] flex-col overflow-hidden bg-forest-950 text-ivory shadow-2xl transition-transform duration-150 ease-silk " +
            (open ? "translate-x-0" : "-translate-x-full")
          }
        >
          <div className="grain relative flex items-center justify-between px-5 pb-5 pt-6">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-[#F7F2E8] p-1">
                <Seal className="h-10 w-10" idPrefix="drawer-seal" />
              </span>
              <div>
                <p className="font-display text-lg leading-none text-ivory">Campus IT</p>
                <p className="mt-1.5 text-[8px] font-bold uppercase tracking-[0.2em] text-ivory/45">
                  Thangavelu Engineering College
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-ivory/70 transition hover:bg-white/10 hover:text-ivory"
              aria-label="Close navigation"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          </div>
          <div className="h-px w-full bg-gradient-to-r from-transparent via-gold-500/30 to-transparent" />

          <nav className="flex-1 overflow-y-auto px-4 py-4">
            {groups.map((group) => (
              <div key={group.label} className="mb-5">
                <p className="mb-2 px-3 text-[9px] font-bold uppercase tracking-[0.24em] text-ivory/30">
                  {group.label}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = item.id === activeId;
                    return (
                      <Link
                        key={item.id}
                        href={hrefOf(item)}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={
                          "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13px] transition " +
                          (active
                            ? "bg-ivory font-semibold text-forest-900"
                            : "font-medium text-ivory/65 hover:bg-white/[0.06] hover:text-ivory")
                        }
                      >
                        <Icon
                          name={item.icon}
                          className={"h-[17px] w-[17px] " + (active ? "text-forest-800" : "text-ivory/40")}
                        />
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-white/10 px-5 py-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-gold-500/20 text-[10px] font-bold text-gold-200 ring-1 ring-gold-500/30">
                {initials(name || email)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold text-ivory">{name || email}</p>
                <p className="truncate text-[9px] uppercase tracking-[0.16em] text-ivory/40">{role}</p>
              </div>
            </div>
            <form action={signOut}>
              <button className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] py-2.5 text-[12px] font-medium text-ivory/70 transition hover:bg-white/10 hover:text-ivory">
                <Icon name="logout" className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </aside>
      </div>
    </>
  );
}
