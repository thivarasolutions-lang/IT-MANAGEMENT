import type { ReactNode } from "react";

export const inp =
  "w-full rounded-xl border border-line bg-white/90 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/55 outline-none transition duration-200 focus:border-forest-400 focus:bg-white focus:ring-4 focus:ring-forest-700/10";

export const card = "surface";

export const btn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-[12.5px] font-semibold tracking-[0.01em] text-ivory shadow-[0_10px_24px_-16px_rgba(7,59,42,.9)] transition-all duration-150 ease-silk hover:-translate-y-0.5 hover:bg-forest-950 hover:shadow-lift active:translate-y-0 active:scale-[.99] disabled:pointer-events-none disabled:opacity-55";

export const btn2 =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white/75 px-3.5 py-2 text-[12.5px] font-semibold text-forest-900 transition-all duration-150 hover:-translate-y-0.5 hover:border-forest-200 hover:bg-white hover:shadow-soft active:translate-y-0";

export const btnAccent =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gold-500 px-4 py-2.5 text-[12.5px] font-semibold text-forest-950 shadow-[0_12px_24px_-16px_rgba(192,154,78,.9)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-gold-400 active:translate-y-0";

export const label = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-muted";

const tones: Record<string, { pill: string; dot: string }> = {
  open: { pill: "bg-sky-50 text-sky-800 ring-1 ring-sky-200/70", dot: "bg-sky-500" },
  pending: { pill: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70", dot: "bg-amber-500" },
  in_progress: { pill: "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-200/70", dot: "bg-indigo-500" },
  waiting_for_approval: { pill: "bg-violet-50 text-violet-800 ring-1 ring-violet-200/70", dot: "bg-violet-500" },
  completed: { pill: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70", dot: "bg-emerald-500" },
  closed: { pill: "bg-stone-100 text-stone-600 ring-1 ring-stone-200/80", dot: "bg-stone-400" },
  low: { pill: "bg-stone-100 text-stone-600 ring-1 ring-stone-200/80", dot: "bg-stone-400" },
  medium: { pill: "bg-sky-50 text-sky-800 ring-1 ring-sky-200/70", dot: "bg-sky-500" },
  high: { pill: "bg-orange-50 text-orange-800 ring-1 ring-orange-200/70", dot: "bg-orange-500" },
  critical: { pill: "bg-rose-50 text-rose-800 ring-1 ring-rose-200/80", dot: "bg-rose-500" },
  approved: { pill: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70", dot: "bg-emerald-500" },
  rejected: { pill: "bg-rose-50 text-rose-800 ring-1 ring-rose-200/80", dot: "bg-rose-500" },
  need_clarification: { pill: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70", dot: "bg-amber-500" },
  working: { pill: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70", dot: "bg-emerald-500" },
  faulty: { pill: "bg-rose-50 text-rose-800 ring-1 ring-rose-200/80", dot: "bg-rose-500" },
  under_maintenance: { pill: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70", dot: "bg-amber-500" },
  scrapped: { pill: "bg-stone-100 text-stone-500 ring-1 ring-stone-200/80", dot: "bg-stone-400" },
  invoice: { pill: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70", dot: "bg-emerald-500" },
  quotation: { pill: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70", dot: "bg-amber-500" },
  bill: { pill: "bg-sky-50 text-sky-800 ring-1 ring-sky-200/70", dot: "bg-sky-500" },
};

export function Badge({ v }: { v: string }) {
  const t = tones[v] ?? { pill: "bg-stone-100 text-stone-600 ring-1 ring-stone-200/80", dot: "bg-stone-400" };
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] " +
        t.pill
      }
    >
      <span className={"h-1.5 w-1.5 rounded-full " + t.dot} />
      {String(v).replace(/_/g, " ")}
    </span>
  );
}

export function PageHead({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-2.5 flex items-center gap-2">{eyebrow}<span className="h-px w-8 bg-gold-500/50" /></p>}
        <h1 className="text-[28px] leading-[1.08] text-forest-950 md:text-[34px]">{title}</h1>
        {description && <p className="mt-2.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Denied() {
  return (
    <div className="surface mx-auto mt-16 max-w-md p-10 text-center">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-100">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-6 w-6">
          <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
          <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
        </svg>
      </div>
      <h2 className="mt-5 text-xl text-forest-950">Restricted area</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        You do not have permission to open this page. Please contact a system administrator if you
        believe this is a mistake.
      </p>
    </div>
  );
}

export const ago = (d: string) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000));
