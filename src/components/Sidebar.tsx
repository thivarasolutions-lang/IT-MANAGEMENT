"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "./Icon";
import { Seal } from "./Brand";
import { activeItemId, hrefOf, type NavGroup } from "@/lib/nav";

export default function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const activeId = activeItemId(groups, pathname, params);

  return (
    <aside className="sticky top-0 hidden h-screen w-[276px] shrink-0 md:block">
      <div className="grain relative flex h-full flex-col overflow-hidden bg-forest-950 text-ivory">
        {/* Ambient light */}
        <div className="pointer-events-none absolute -left-24 -top-32 h-72 w-72 rounded-full bg-gold-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-1/3 h-64 w-64 rounded-full bg-forest-500/25 blur-3xl" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

        {/* Brand */}
        <div className="relative px-6 pb-6 pt-7">
          <Link href="/dashboard" className="flex items-center gap-3 rounded-2xl transition duration-150 hover:opacity-95">
            <span className="relative grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-[#F7F2E8] p-1 shadow-[0_14px_30px_-14px_rgba(0,0,0,.6)] ring-1 ring-white/20">
              <Seal className="h-[42px] w-[42px]" idPrefix="sidebar-seal" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[20px] leading-none tracking-[0.01em] text-ivory">Campus IT</span>
              <span className="mt-1.5 block text-[8px] font-bold uppercase leading-[1.5] tracking-[0.2em] text-ivory/45">
                Thangavelu
                <br />
                Engineering College
              </span>
            </span>
          </Link>
          <div className="mt-5 h-px w-full bg-gradient-to-r from-transparent via-ivory/12 to-transparent" />
        </div>

        {/* Navigation */}
        <nav className="sidebar-scroll relative flex-1 overflow-y-auto px-4 pb-4">
          {groups.map((group, gi) => (
            <div key={group.label} className={gi === 0 ? "mb-5" : "mb-5"}>
              <p className="mb-2 flex items-center gap-2 px-3 text-[9px] font-bold uppercase tracking-[0.26em] text-ivory/30">
                {group.label}
                <span className="h-px flex-1 bg-ivory/8" />
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = item.id === activeId;
                  return (
                    <Link
                      key={item.id}
                      href={hrefOf(item)}
                      aria-current={active ? "page" : undefined}
                      className={
                        "group relative flex items-center gap-3 rounded-xl px-3 py-[9px] text-[12.5px] transition-all duration-150 ease-silk " +
                        (active
                          ? "bg-ivory font-semibold text-forest-900 shadow-[0_10px_24px_-14px_rgba(0,0,0,.8)]"
                          : "font-medium text-ivory/60 hover:bg-white/[0.055] hover:text-ivory")
                      }
                    >
                      {active && (
                        <span className="absolute -left-4 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-gold-400" />
                      )}
                      <Icon
                        name={item.icon}
                        className={
                          "h-[17px] w-[17px] shrink-0 transition-colors duration-150 " +
                          (active ? "text-forest-800" : "text-ivory/40 group-hover:text-gold-300")
                        }
                      />
                      <span className="truncate">{item.label}</span>
                      {active && <span className="ml-auto h-1 w-1 rounded-full bg-gold-500" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="relative px-5 pb-5 pt-3">
          <div className="rounded-2xl border border-ivory/10 bg-white/[0.035] p-4 backdrop-blur-sm">
            <p className="font-display text-[13px] italic text-gold-200/90">Faith · Peace · Wisdom</p>
            <div className="my-2.5 h-px bg-gradient-to-r from-gold-500/40 to-transparent" />
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/30">
              Campus IT Manager · v2
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
