import { ICON_NAMES, type IconName } from "@/components/Icon";

export type NavItem = {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  roles?: string[];
  query?: string;
  custom?: boolean;
  hidden?: boolean;
};

export type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

/** What gets stored in the database (app_settings, key = "nav"). */
export type SavedNav = {
  groups: {
    id: string;
    label: string;
    items: {
      id: string;
      label?: string;
      hidden?: boolean;
      custom?: boolean;
      href?: string;
      icon?: string;
      roles?: string[];
    }[];
  }[];
};

const ADMIN = ["system_admin"];
const ADMIN_PRINCIPAL = ["system_admin", "principal"];
export const ROLE_CHOICES: { value: string; label: string; roles?: string[] }[] = [
  { value: "all", label: "Everyone" },
  { value: "admin", label: "Admin only", roles: ADMIN },
  { value: "admin_principal", label: "Admin + Principal", roles: ADMIN_PRINCIPAL },
];

/** The menu that ships with the app. Ids must never change. */
export const DEFAULT_GROUPS: NavGroup[] = [
  {
    id: "overview",
    label: "Overview",
    items: [{ id: "dashboard", label: "Dashboard", href: "/dashboard", icon: "dashboard" }],
  },
  {
    id: "estate",
    label: "Estate",
    items: [
      { id: "setup", label: "College Setup", href: "/setup", icon: "building", roles: ADMIN },
      { id: "scan", label: "Scan QR / Barcode", href: "/scan", icon: "search" },
      { id: "assets", label: "Asset Register", href: "/assets", icon: "assets" },
      { id: "computers", label: "Computers", href: "/assets", icon: "monitor", query: "cat=Computer" },
      { id: "printers", label: "Printers", href: "/assets", icon: "printer", query: "cat=Printer" },
      { id: "network", label: "Network Devices", href: "/assets", icon: "wifi", query: "cat=Network%20Device" },
      { id: "ups", label: "UPS", href: "/assets", icon: "battery", query: "cat=UPS" },
      { id: "import", label: "Import Excel / CSV", href: "/import", icon: "upload", roles: ADMIN },
      { id: "bills", label: "Bills & Invoices", href: "/bills", icon: "receipt" },
      { id: "transfers", label: "Asset Transfers", href: "/transfers", icon: "transfer" },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    items: [
      { id: "tickets", label: "Tickets & Maintenance", href: "/tickets", icon: "wrench" },
      { id: "stock", label: "Stock", href: "/stock", icon: "boxes" },
      { id: "purchase", label: "Purchase Requests", href: "/purchase", icon: "cart" },
      { id: "approvals", label: "Principal Approvals", href: "/approvals", icon: "shield" },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      { id: "reports", label: "Reports", href: "/reports", icon: "chart" },
      { id: "notifications", label: "Notifications", href: "/notifications", icon: "bell" },
      { id: "users", label: "Users", href: "/users", icon: "users", roles: ADMIN },
      { id: "audit", label: "Audit Logs", href: "/audit", icon: "scroll" },
      { id: "menu-settings", label: "Menu Settings", href: "/settings/menu", icon: "settings", roles: ADMIN },
    ],
  },
];

/** The item that must always stay visible, otherwise the admin could lock themselves out. */
export const LOCKED_ITEM = "menu-settings";

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
export const defaultNav = (): NavGroup[] => clone(DEFAULT_GROUPS);

function splitHref(href: string): { href: string; query?: string } {
  const [path, q] = href.split("?");
  return q ? { href: path, query: q } : { href: path };
}

/** Normalises a user supplied internal path: must start with "/", never "//". */
export function cleanPath(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const v = input.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.length > 200) return null;
  try {
    const u = new URL(v, "http://local.invalid");
    if (u.origin !== "http://local.invalid") return null;
    return u.pathname + u.search;
  } catch {
    return null;
  }
}

const ID_RE = /^[a-z0-9][a-z0-9_-]{0,48}$/i;
const ALLOWED_ROLES = new Set(["system_admin", "principal", "hod", "lab_incharge"]);

/** Validates untrusted input (from the editor) before it is stored. */
export function sanitizeSaved(input: unknown): SavedNav {
  const out: SavedNav = { groups: [] };
  const raw = (input as any)?.groups;
  if (!Array.isArray(raw)) throw new Error("Invalid menu data");
  const defaultIds = new Set(DEFAULT_GROUPS.flatMap((g) => g.items.map((i) => i.id)));
  const seenItems = new Set<string>();
  const seenGroups = new Set<string>();
  for (const g of raw.slice(0, 20)) {
    const gid = String(g?.id ?? "");
    if (!ID_RE.test(gid) || seenGroups.has(gid)) continue;
    seenGroups.add(gid);
    const items: SavedNav["groups"][number]["items"] = [];
    for (const it of (Array.isArray(g?.items) ? g.items : []).slice(0, 100)) {
      const id = String(it?.id ?? "");
      if (!ID_RE.test(id) || seenItems.has(id)) continue;
      const label = String(it?.label ?? "").trim().slice(0, 40);
      if (defaultIds.has(id)) {
        seenItems.add(id);
        items.push({ id, label: label || undefined, hidden: id === LOCKED_ITEM ? false : !!it?.hidden });
      } else if (it?.custom) {
        const href = cleanPath(it?.href);
        if (!href || !label) continue;
        seenItems.add(id);
        const icon = ICON_NAMES.includes(it?.icon) ? String(it.icon) : "file";
        const roles = Array.isArray(it?.roles) ? it.roles.filter((r: any) => ALLOWED_ROLES.has(r)) : [];
        items.push({ id, custom: true, label, href, icon, hidden: !!it?.hidden, roles: roles.length ? roles : undefined });
      }
    }
    out.groups.push({ id: gid, label: String(g?.label ?? "").trim().slice(0, 40) || gid, items });
  }
  return out;
}

/** Merges the stored settings onto the built-in menu. Never throws. */
export function resolveNav(saved: unknown): NavGroup[] {
  const base = defaultNav();
  const byId = new Map<string, { item: NavItem; gid: string }>();
  base.forEach((g) => g.items.forEach((i) => byId.set(i.id, { item: i, gid: g.id })));

  let clean: SavedNav;
  try {
    clean = sanitizeSaved(saved);
  } catch {
    return base;
  }
  if (!clean.groups.length) return base;

  const used = new Set<string>();
  const groups: NavGroup[] = clean.groups.map((g) => ({
    id: g.id,
    label: g.label,
    items: g.items.flatMap((s): NavItem[] => {
      if (s.custom) {
        const { href, query } = splitHref(s.href!);
        return [{ id: s.id, label: s.label!, href, query, icon: s.icon as IconName, roles: s.roles, custom: true, hidden: !!s.hidden }];
      }
      const d = byId.get(s.id);
      if (!d) return [];
      used.add(s.id);
      return [{ ...d.item, label: s.label || d.item.label, hidden: s.id === LOCKED_ITEM ? false : !!s.hidden }];
    }),
  }));

  // New built-in items (added in later versions) show up at the end of their own group.
  for (const bg of base) {
    let target = groups.find((g) => g.id === bg.id);
    if (!target) {
      target = { id: bg.id, label: bg.label, items: [] };
      groups.push(target);
    }
    for (const it of bg.items) if (!used.has(it.id)) target.items.push(it);
  }
  return groups;
}

/** Drops items the person's roles cannot see (hidden items are kept unless dropHidden). */
export function filterNav(groups: NavGroup[], roles: string[], dropHidden = true): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) => (!dropHidden || !i.hidden) && (!i.roles || i.roles.some((r) => roles.includes(r)))
      ),
    }))
    .filter((g) => g.items.length > 0);
}

type Params = { get(name: string): string | null };

/** The one menu item that matches the current URL (most specific wins). */
export function activeItemId(groups: NavGroup[], pathname: string, params: Params): string | null {
  let best: { id: string; score: number } | null = null;
  for (const g of groups) {
    for (const item of g.items) {
      if (!(pathname === item.href || pathname.startsWith(item.href + "/"))) continue;
      const q = new URLSearchParams(item.query ?? "");
      let ok = true;
      let n = 0;
      q.forEach((v, k) => {
        n++;
        if ((params.get(k) ?? "").toLowerCase() !== v.toLowerCase()) ok = false;
      });
      if (!ok) continue;
      const score = n * 1000 + item.href.length;
      if (!best || score > best.score) best = { id: item.id, score };
    }
  }
  return best?.id ?? null;
}

export function sectionFor(groups: NavGroup[], pathname: string, params: Params): { title: string; group: string } {
  const id = activeItemId(groups, pathname, params);
  for (const g of groups) {
    const item = g.items.find((i) => i.id === id);
    if (item) return { title: item.label, group: g.label };
  }
  return { title: "Dashboard", group: "Overview" };
}

export function hrefOf(item: NavItem) {
  return item.href + (item.query ? `?${item.query}` : "");
}
