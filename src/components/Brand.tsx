import type { ReactNode } from "react";

/* Official Thangavelu Engineering College logo (files live in /public). */
export function Seal({
  className = "h-12 w-12",
}: {
  className?: string;
  draw?: boolean;
  idPrefix?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-seal.png"
      alt="Thangavelu Engineering College emblem"
      className={`object-contain ${className}`}
      draggable={false}
    />
  );
}

/* Full horizontal logo (emblem + college name). */
export function Logo({ className = "h-14 w-auto" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo.png"
      alt="Thangavelu Engineering College, Chennai"
      className={`object-contain ${className}`}
      draggable={false}
    />
  );
}

export function Wordmark({
  tone = "dark",
  className = "",
  size = "md",
}: {
  tone?: "dark" | "light";
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = {
    sm: { name: "text-xl", sub: "text-[8px] tracking-[0.24em]", rule: "w-3" },
    md: { name: "text-[26px]", sub: "text-[9px] tracking-[0.3em]", rule: "w-4" },
    lg: { name: "text-4xl md:text-[42px]", sub: "text-[10px] tracking-[0.34em]", rule: "w-6" },
  }[size];

  return (
    <div className={`leading-none ${className}`}>
      <p className={`font-display font-medium tracking-[0.015em] ${sizes.name} ${tone === "light" ? "text-ivory" : "text-forest-900"}`}>
        Thangavelu
      </p>
      <div className="mt-2 flex items-center gap-2.5">
        <span className={`h-px ${sizes.rule} bg-gold-500/70`} />
        <p className={`font-bold uppercase ${sizes.sub} ${tone === "light" ? "text-ivory/60" : "text-muted"}`}>
          Engineering College
        </p>
      </div>
    </div>
  );
}

export function BrandLockup({
  tone = "dark",
  size = "md",
  className = "",
  product = true,
}: {
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  className?: string;
  product?: boolean;
}) {
  const logoSizes = { sm: "h-10", md: "h-14", lg: "h-16 md:h-20" }[size];
  return (
    <div className={`flex flex-col items-start gap-3 ${className}`}>
      <div className="relative">
        <div className="absolute inset-0 rounded-2xl bg-gold-300/20 blur-xl" />
        <div className="relative rounded-2xl bg-white px-4 py-3 shadow-[0_10px_30px_-12px_rgba(0,0,0,.45)] ring-1 ring-white/30">
          <Logo className={`${logoSizes} w-auto`} />
        </div>
      </div>
      {product && (
        <p className={`flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.28em] ${tone === "light" ? "text-gold-300" : "text-gold-600"}`}>
          <span className="inline-block h-1 w-1 rounded-full bg-gold-500" />
          Campus IT Manager
        </p>
      )}
    </div>
  );
}

export function Monogram({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <div className={`grid place-items-center rounded-full bg-forest-900 font-display text-sm font-semibold text-ivory ${className}`}>
      T
    </div>
  );
}

export function BrandMark(): ReactNode {
  return <Seal className="h-10 w-10" />;
}
