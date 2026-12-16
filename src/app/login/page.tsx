"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { BrandLockup, Seal } from "@/components/Brand";
import { Icon } from "@/components/Icon";

const field =
  "peer w-full rounded-xl border border-line bg-white/90 py-3.5 pl-11 pr-4 text-[13.5px] text-ink shadow-[0_1px_0_rgba(255,255,255,.8)_inset] outline-none transition duration-150 placeholder:text-muted/50 focus:border-forest-400 focus:bg-white focus:ring-4 focus:ring-forest-700/10";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) {
      setErr(error.message);
      setBusy(false);
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next") || "";
    window.location.href = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login") ? next : "/dashboard";
  }

  return (
    <main className="min-h-screen bg-paper lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ——— Brand panel ——— */}
      <section className="grain relative flex flex-col justify-between overflow-hidden bg-forest-950 px-6 py-7 text-ivory sm:px-10 lg:min-h-screen lg:px-12 lg:py-12 xl:px-16">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -right-40 -top-44 h-[520px] w-[520px]" style={{ background: "radial-gradient(closest-side, rgba(192,154,78,.16), transparent)" }} />
          <div className="absolute -bottom-48 -left-24 h-[460px] w-[460px]" style={{ background: "radial-gradient(closest-side, rgba(31,122,86,.32), transparent)" }} />
          <div className="absolute right-[8%] top-[18%] h-[420px] w-[420px] rounded-full border border-ivory/[0.07]" />
          <div className="absolute right-[14%] top-[24%] h-[330px] w-[330px] rounded-full border border-gold-500/12" />
          <div className="absolute right-[22%] top-[31%] h-[230px] w-[230px] rounded-full border border-ivory/[0.06]" />
          <div className="absolute -bottom-24 -right-28 h-[430px] w-[430px] opacity-[0.055]">
            <Seal className="h-full w-full" idPrefix="login-watermark" />
          </div>
          <div className="absolute left-[12%] top-[38%] h-1.5 w-1.5 rounded-full bg-gold-400/60 animate-float" />
          <div className="absolute left-[22%] top-[62%] h-1 w-1 rounded-full bg-ivory/30 animate-float-slow" />
        </div>

        <div className="relative animate-rise-1">
          <BrandLockup tone="light" size="md" className="lg:hidden" />
          <BrandLockup tone="light" size="lg" className="hidden lg:flex" />
        </div>

        <div className="relative mt-10 hidden max-w-[470px] lg:block">
          <p className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-[0.26em] text-gold-300 animate-rise-1">
            <span className="h-px w-8 bg-gold-400/60" />
            The campus command centre
          </p>
          <h1 className="mt-6 text-[42px] leading-[1.1] tracking-[-0.02em] text-ivory xl:text-[48px] animate-rise-2">
            A connected campus,
            <br />
            <span className="italic text-gold-200">quietly managed.</span>
          </h1>
          <p className="mt-5 max-w-[410px] text-[13px] leading-[1.8] text-ivory/55 animate-rise-3">
            Every asset, repair, purchase and report for Thangavelu Engineering College — gathered
            into one calm, considered workspace.
          </p>

          <div className="mt-9 grid gap-3.5 animate-rise-4">
            {[
              { icon: "assets" as const, title: "The estate, at a glance", text: "A living register of labs, devices and warranty." },
              { icon: "wrench" as const, title: "Maintenance, resolved", text: "From first complaint to signed-off repair." },
              { icon: "shield" as const, title: "Procurement, governed", text: "Requests, approvals and audit trails in order." },
            ].map((f) => (
              <div key={f.title} className="group flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ivory/12 bg-white/[0.04] text-gold-300 transition duration-150 group-hover:border-gold-400/40 group-hover:bg-gold-400/10">
                  <Icon name={f.icon} className="h-[17px] w-[17px]" />
                </span>
                <div>
                  <p className="text-[12.5px] font-semibold text-ivory/90">{f.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ivory/40">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-10 flex items-end justify-between gap-6 border-t border-ivory/10 pt-6">
          <div>
            <p className="font-display text-[15px] italic text-gold-200/85">Faith · Peace · Wisdom</p>
            <p className="mt-2 text-[9px] uppercase tracking-[0.22em] text-ivory/30">
              IT Highway (OMR), Chennai · Anna University · AICTE
            </p>
          </div>
          <div className="hidden text-right text-[9px] uppercase tracking-[0.2em] text-ivory/30 sm:block">
            <p>Est. 1999</p>
            <p className="mt-1.5 text-gold-400/60">Campus IT · v2</p>
          </div>
        </div>
      </section>

      {/* ——— Sign-in panel ——— */}
      <section className="relative flex min-h-[70vh] flex-col px-5 pb-8 pt-10 sm:px-10 lg:min-h-screen lg:px-16 lg:pb-10 lg:pt-12 xl:px-24">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-24 top-24 h-64 w-64" style={{ background: "radial-gradient(closest-side, rgba(226,200,140,.14), transparent)" }} />
          <div className="absolute -left-20 bottom-10 h-64 w-64" style={{ background: "radial-gradient(closest-side, rgba(110,190,150,.12), transparent)" }} />
        </div>

        <div className="relative hidden items-center justify-between lg:flex">
          <span className="text-[9px] font-bold uppercase tracking-[0.24em] text-muted/60">Secure sign-in</span>
          <a
            href="mailto:it@tec.edu.in"
            className="flex items-center gap-2 text-[10.5px] font-medium text-muted transition hover:text-forest-900"
          >
            <Icon name="mail" className="h-3.5 w-3.5" />
            Need help? Contact IT
          </a>
        </div>

        <div className="relative mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-8 lg:py-10">
          <div className="stagger">
            <p className="eyebrow flex items-center gap-2">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-forest-900 text-ivory">
                <Icon name="lock" className="h-2.5 w-2.5" strokeWidth={2.2} />
              </span>
              Authorised access
            </p>
            <h1 className="mt-5 text-[38px] leading-[1.05] text-forest-950 sm:text-[44px]">Welcome back.</h1>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Sign in with your college account to manage the IT estate, support desk and
              procurement.
            </p>
          </div>

          <form onSubmit={submit} className="stagger mt-9 space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                College email
              </label>
              <div className="relative">
                <Icon
                  name="mail"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-muted/60 transition peer-focus:text-forest-700"
                />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@tec.edu.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={field}
                />
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="password" className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                  Password
                </label>
                <span className="text-[10px] text-muted/50">Case sensitive</span>
              </div>
              <div className="relative">
                <Icon
                  name="lock"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-muted/60"
                />
                <input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={field + " pr-12"}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted/60 transition hover:bg-forest-50 hover:text-forest-800"
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  <Icon name={show ? "eye-off" : "eye"} className="h-[17px] w-[17px]" />
                </button>
              </div>
            </div>

            {err && (
              <div className="flex items-start gap-2.5 rounded-xl border border-rose-200/70 bg-rose-50/80 px-3.5 py-3 text-[12px] text-rose-800 animate-fade">
                <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
                <span className="leading-relaxed">{err}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="group relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl bg-forest-900 py-3.5 text-[12.5px] font-semibold tracking-[0.03em] text-ivory shadow-[0_18px_36px_-20px_rgba(7,59,42,.9)] transition-all duration-150 ease-silk hover:-translate-y-0.5 hover:bg-forest-950 hover:shadow-[0_24px_44px_-20px_rgba(7,59,42,.7)] active:translate-y-0 disabled:pointer-events-none disabled:opacity-70"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/12 to-transparent transition-transform duration-150 group-hover:translate-x-full" />
              {busy ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-[1.6px] border-ivory/30 border-t-ivory" />
                  Signing you in…
                </>
              ) : (
                <>
                  Sign in to workspace
                  <Icon name="arrow-right" className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                </>
              )}
            </button>
          </form>

          <div className="stagger mt-8 flex items-center gap-3 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/50">
            <span className="grid h-6 w-6 place-items-center rounded-full border border-line">
              <Icon name="shield" className="h-3 w-3" />
            </span>
            Authorised personnel only
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>

        <div className="relative flex flex-col items-center justify-between gap-2 border-t border-line/70 pt-5 text-[9px] uppercase tracking-[0.18em] text-muted/55 sm:flex-row">
          <p>© {new Date().getFullYear()} Thangavelu Engineering College</p>
          <p className="flex items-center gap-1.5">
            <span className="h-1 w-1 rounded-full bg-gold-500" />
            Campus IT Manager
          </p>
        </div>
      </section>
    </main>
  );
}
