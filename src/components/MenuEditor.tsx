"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Icon, ICON_NAMES, type IconName } from "./Icon";
import { saveNav, resetNav } from "@/app/actions";
import { LOCKED_ITEM, ROLE_CHOICES, hrefOf, type NavGroup, type NavItem } from "@/lib/nav";
import { btn, btn2, inp, label } from "@/lib/ui";

type Target = { label: string; value: string };

const PICKABLE_ICONS: IconName[] = [
  "dashboard", "assets", "monitor", "printer", "wifi", "battery", "server", "package", "boxes",
  "cart", "receipt", "chart", "wrench", "users", "file", "building", "shield", "bell", "calendar",
  "mail", "sparkles", "settings",
].filter((n) => (ICON_NAMES as string[]).includes(n)) as IconName[];

const iconBtn =
  "grid h-8 w-8 place-items-center rounded-lg border border-line bg-white/80 text-forest-900 transition hover:bg-white disabled:opacity-35 disabled:hover:bg-white/80";

function roleValue(roles?: string[]) {
  if (!roles || !roles.length) return "all";
  return ROLE_CHOICES.find((r) => r.roles && r.roles.join() === roles.join())?.value ?? "all";
}

export default function MenuEditor({ initial, targets }: { initial: NavGroup[]; targets: Target[] }) {
  const router = useRouter();
  const [groups, setGroups] = useState<NavGroup[]>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);

  // add-item form
  const [nLabel, setNLabel] = useState("");
  const [nTarget, setNTarget] = useState(targets[0]?.value ?? "custom");
  const [nCustom, setNCustom] = useState("/");
  const [nIcon, setNIcon] = useState<IconName>("file");
  const [nGroup, setNGroup] = useState(initial[0]?.id ?? "");
  const [nRole, setNRole] = useState("all");

  const dirty = (g: NavGroup[]) => {
    setGroups(g);
    setMsg(null);
  };

  function patchItem(id: string, patch: Partial<NavItem>) {
    dirty(groups.map((g) => ({ ...g, items: g.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })));
  }

  function move(gi: number, ii: number, dir: -1 | 1) {
    const next = groups.map((g) => ({ ...g, items: [...g.items] }));
    const items = next[gi].items;
    const to = ii + dir;
    if (to < 0 || to >= items.length) return;
    [items[ii], items[to]] = [items[to], items[ii]];
    dirty(next);
  }

  function moveToGroup(gi: number, ii: number, targetId: string) {
    const next = groups.map((g) => ({ ...g, items: [...g.items] }));
    const [item] = next[gi].items.splice(ii, 1);
    const tg = next.find((g) => g.id === targetId);
    if (!tg) return;
    tg.items.push(item);
    dirty(next);
  }

  function remove(id: string) {
    dirty(groups.map((g) => ({ ...g, items: g.items.filter((i) => i.id !== id) })));
  }

  function addItem(e: React.FormEvent) {
    e.preventDefault();
    const text = nLabel.trim();
    const target = nTarget === "custom" ? nCustom.trim() : nTarget;
    if (!text) return setMsg({ ok: false, text: "Give the menu item a name." });
    if (!target.startsWith("/") || target.startsWith("//"))
      return setMsg({ ok: false, text: "The link must be a page path starting with /, for example /assets?cat=Scanner" });
    const [path, query] = target.split("?");
    const role = ROLE_CHOICES.find((r) => r.value === nRole);
    const item: NavItem = {
      id: "c" + Date.now().toString(36),
      label: text,
      href: path,
      query: query || undefined,
      icon: nIcon,
      roles: role?.roles,
      custom: true,
    };
    dirty(groups.map((g) => (g.id === nGroup ? { ...g, items: [...g.items, item] } : g)));
    setNLabel("");
    setNCustom("/");
  }

  function payload() {
    return JSON.stringify({
      groups: groups.map((g) => ({
        id: g.id,
        label: g.label,
        items: g.items.map((i) => ({
          id: i.id,
          label: i.label,
          hidden: !!i.hidden,
          ...(i.custom ? { custom: true, href: hrefOf(i), icon: i.icon, roles: i.roles } : {}),
        })),
      })),
    });
  }

  function save() {
    start(async () => {
      const r = await saveNav(payload());
      setMsg(r.ok ? { ok: true, text: "Menu saved. The sidebar is updated." } : { ok: false, text: r.error || "Could not save." });
      if (r.ok) router.refresh();
    });
  }

  function reset() {
    start(async () => {
      const r = await resetNav();
      setConfirmReset(false);
      if (r.ok) {
        setMsg({ ok: true, text: "Menu reset to the default. Reloading…" });
        window.location.reload();
      } else setMsg({ ok: false, text: r.error || "Could not reset." });
    });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-5">
        {groups.map((g, gi) => (
          <section key={g.id} className="surface overflow-hidden">
            <div className="flex items-center gap-3 border-b border-line/80 bg-paper/60 px-5 py-3">
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-muted/70">Section</span>
              <input
                value={g.label}
                maxLength={40}
                aria-label="Section name"
                onChange={(e) => dirty(groups.map((x) => (x.id === g.id ? { ...x, label: e.target.value } : x)))}
                className="w-full max-w-[260px] rounded-lg border border-transparent bg-transparent px-2 py-1 text-[13px] font-semibold text-forest-950 outline-none hover:border-line focus:border-forest-400 focus:bg-white"
              />
            </div>
            <ul className="divide-y divide-line/60">
              {g.items.length === 0 && <li className="px-5 py-4 text-[12px] text-muted">No items in this section.</li>}
              {g.items.map((item, ii) => {
                const locked = item.id === LOCKED_ITEM;
                return (
                  <li key={item.id} className={"flex flex-wrap items-center gap-2.5 px-5 py-3 " + (item.hidden ? "opacity-55" : "")}>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-800 ring-1 ring-forest-100">
                      <Icon name={item.icon} className="h-4 w-4" />
                    </span>
                    <div className="min-w-[160px] flex-1">
                      <input
                        value={item.label}
                        maxLength={40}
                        aria-label="Menu name"
                        onChange={(e) => patchItem(item.id, { label: e.target.value })}
                        className="w-full rounded-lg border border-line/70 bg-white/80 px-2.5 py-1.5 text-[12.5px] text-ink outline-none focus:border-forest-400 focus:ring-4 focus:ring-forest-700/10"
                      />
                      <p className="mt-1 truncate px-1 text-[10px] text-muted/70">
                        {hrefOf(item)}
                        {item.custom && <span className="ml-2 rounded bg-gold-100 px-1.5 py-px text-[8.5px] font-bold uppercase tracking-wider text-gold-700">Custom</span>}
                      </p>
                    </div>
                    <select
                      aria-label="Move to section"
                      value={g.id}
                      onChange={(e) => moveToGroup(gi, ii, e.target.value)}
                      className="rounded-lg border border-line bg-white/80 px-2 py-1.5 text-[11px] text-forest-900"
                    >
                      {groups.map((x) => (
                        <option key={x.id} value={x.id}>{x.label || x.id}</option>
                      ))}
                    </select>
                    <button type="button" className={iconBtn} disabled={ii === 0} onClick={() => move(gi, ii, -1)} aria-label="Move up">
                      <Icon name="arrow-right" className="h-3.5 w-3.5 -rotate-90" />
                    </button>
                    <button type="button" className={iconBtn} disabled={ii === g.items.length - 1} onClick={() => move(gi, ii, 1)} aria-label="Move down">
                      <Icon name="arrow-right" className="h-3.5 w-3.5 rotate-90" />
                    </button>
                    <button
                      type="button"
                      className={iconBtn}
                      disabled={locked}
                      title={locked ? "This item always stays visible so you can come back here" : item.hidden ? "Show in menu" : "Hide from menu"}
                      aria-label={item.hidden ? "Show in menu" : "Hide from menu"}
                      onClick={() => patchItem(item.id, { hidden: !item.hidden })}
                    >
                      <Icon name={item.hidden ? "lock" : "eye"} className="h-3.5 w-3.5" />
                    </button>
                    {item.custom && (
                      <button type="button" className={iconBtn + " text-rose-600"} onClick={() => remove(item.id)} aria-label="Delete item">
                        <Icon name="close" className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        <div className="surface sticky bottom-4 z-10 flex flex-wrap items-center gap-3 p-4">
          <button className={btn} onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save menu"}
          </button>
          {!confirmReset ? (
            <button className={btn2} onClick={() => setConfirmReset(true)} disabled={pending}>
              Reset to default
            </button>
          ) : (
            <span className="flex items-center gap-2 text-[12px] text-muted">
              Remove all menu changes?
              <button className={btn2 + " !border-rose-200 !text-rose-700"} onClick={reset} disabled={pending}>Yes, reset</button>
              <button className={btn2} onClick={() => setConfirmReset(false)}>Cancel</button>
            </span>
          )}
          {msg && (
            <p role="status" className={"text-[12px] font-medium " + (msg.ok ? "text-emerald-700" : "text-rose-700")}>
              {msg.text}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={addItem} className="surface h-fit space-y-4 p-5 xl:sticky xl:top-24">
        <div>
          <p className="eyebrow mb-1">New item</p>
          <h3 className="text-lg text-forest-950">Add a menu item</h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">For example a shortcut to Scanner assets or any page of the app.</p>
        </div>
        <div>
          <label className={label}>Name</label>
          <input className={inp} value={nLabel} maxLength={40} onChange={(e) => setNLabel(e.target.value)} placeholder="e.g. Scanners" />
        </div>
        <div>
          <label className={label}>Opens</label>
          <select className={inp} value={nTarget} onChange={(e) => setNTarget(e.target.value)}>
            {targets.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
            <option value="custom">Custom path…</option>
          </select>
          {nTarget === "custom" && (
            <input className={inp + " mt-2"} value={nCustom} onChange={(e) => setNCustom(e.target.value)} placeholder="/assets?cat=Scanner" />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Section</label>
            <select className={inp} value={nGroup} onChange={(e) => setNGroup(e.target.value)}>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.label || g.id}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Visible to</label>
            <select className={inp} value={nRole} onChange={(e) => setNRole(e.target.value)}>
              {ROLE_CHOICES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className={label}>Icon</label>
          <div className="flex flex-wrap gap-1.5">
            {PICKABLE_ICONS.map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n}
                aria-pressed={nIcon === n}
                onClick={() => setNIcon(n)}
                className={
                  "grid h-9 w-9 place-items-center rounded-lg border transition " +
                  (nIcon === n ? "border-forest-700 bg-forest-900 text-ivory" : "border-line bg-white/80 text-forest-900 hover:bg-white")
                }
              >
                <Icon name={n} className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
        <button className={btn2 + " w-full"} type="submit">
          <Icon name="plus" className="h-4 w-4" />
          Add to menu
        </button>
        <p className="text-[10.5px] leading-relaxed text-muted/80">New items are added at the end of the section. Press “Save menu” to apply.</p>
      </form>
    </div>
  );
}
