"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";

export default function ViewBill({ path, title }: { path: string; title: string }) {
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function show() {
    setErr("");
    setBusy(true);
    const { data, error } = await createClient().storage.from("bills").createSignedUrl(path, 300);
    setBusy(false);
    if (error || !data) setErr("Cannot open");
    else setUrl(data.signedUrl);
  }

  useEffect(() => {
    if (!url) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setUrl("");
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [url]);

  return (
    <>
      <button
        onClick={show}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/70 px-2.5 py-1.5 text-[10.5px] font-semibold text-forest-800 transition hover:border-forest-200 hover:bg-white hover:shadow-sm disabled:opacity-50"
      >
        {busy ? (
          <span className="h-3 w-3 animate-spin rounded-full border border-forest-300 border-t-forest-800" />
        ) : (
          <Icon name="eye" className="h-3.5 w-3.5" />
        )}
        View
      </button>
      {err && <span className="ml-2 text-[10px] text-rose-600">{err}</span>}
      {url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-[70] flex flex-col bg-forest-950/70 p-2 backdrop-blur-md md:p-8 animate-fade"
          onClick={() => setUrl("")}
        >
          <div
            className="mx-auto flex w-full max-w-6xl items-center gap-3 rounded-t-2xl border-b border-line bg-paper px-4 py-3 text-sm"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-forest-50 text-forest-800">
              <Icon name="file" className="h-4 w-4" />
            </span>
            <b className="min-w-0 flex-1 truncate text-[12px] font-semibold text-ink">{title}</b>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-[10.5px] font-semibold text-forest-800 transition hover:bg-forest-50 sm:flex"
            >
              <Icon name="external" className="h-3.5 w-3.5" />
              Open / Download
            </a>
            <button
              onClick={() => setUrl("")}
              className="flex items-center gap-1.5 rounded-lg bg-forest-900 px-3 py-1.5 text-[10.5px] font-semibold text-ivory transition hover:bg-forest-950"
            >
              <Icon name="close" className="h-3.5 w-3.5" />
              Close
            </button>
          </div>
          <iframe
            src={url}
            title={title}
            onClick={(e) => e.stopPropagation()}
            className="mx-auto w-full max-w-6xl flex-1 rounded-b-2xl bg-white"
          />
        </div>
      )}
    </>
  );
}
