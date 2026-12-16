"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";

const badge: Record<string, string> = {
  new: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/70",
  update: "bg-amber-50 text-amber-800 ring-1 ring-amber-200/70",
  same: "bg-stone-100 text-stone-600 ring-1 ring-stone-200/80",
  error: "bg-rose-50 text-rose-800 ring-1 ring-rose-200/80",
};

export default function ImportClient() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<any[] | null>(null);
  const [busy, setBusy] = useState<"preview" | "apply" | null>(null);
  const [msg, setMsg] = useState("");
  const [result, setResult] = useState<any>(null);

  async function preview() {
    if (!file) return setMsg("Choose an Excel (.xlsx) or CSV file first.");
    setBusy("preview");
    setMsg("Reading the sheet…");
    setResult(null);
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/import", { method: "POST", body: fd });
    const j = await r.json();
    setBusy(null);
    if (!r.ok) {
      setItems(null);
      return setMsg(j.error || "The sheet could not be read.");
    }
    setItems(j.items);
    setMsg("");
  }

  async function apply() {
    if (!items) return;
    setBusy("apply");
    setMsg("Applying the changes…");
    const r = await fetch("/api/import/apply", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rows: items.map((i) => i.data) }),
    });
    const j = await r.json();
    setBusy(null);
    if (!r.ok) return setMsg(j.error || "The changes could not be applied.");
    setResult(j);
    setItems(null);
    setMsg("");
    router.refresh();
  }

  const count = (a: string) => (items ?? []).filter((i) => i.action === a).length;
  const todo = count("new") + count("update");

  return (
    <div className="space-y-5">
      <div className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-forest-50 text-forest-800 ring-1 ring-forest-100">
              <Icon name="upload" className="h-[17px] w-[17px]" />
            </span>
            <div>
              <p className="eyebrow">Spreadsheet intake</p>
              <h2 className="mt-1 text-[18px] text-forest-950">Upload your asset sheet</h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-[10.5px]">
            <a
              href="/api/import/template"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white/70 px-3 py-2 font-semibold text-forest-900 transition hover:border-forest-200 hover:bg-white hover:shadow-sm"
            >
              <Icon name="download" className="h-3.5 w-3.5" />
              Template
            </a>
            <a
              href="/api/export"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white/70 px-3 py-2 font-semibold text-forest-900 transition hover:border-forest-200 hover:bg-white hover:shadow-sm"
            >
              <Icon name="file" className="h-3.5 w-3.5" />
              Current assets
            </a>
          </div>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-[1fr_auto] md:items-center">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0] ?? null;
              if (f) {
                setFile(f);
                setItems(null);
                setResult(null);
                setMsg("");
              }
            }}
            className={
              "group flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed px-5 py-5 transition-all duration-150 " +
              (dragging
                ? "border-gold-400 bg-gold-50/60"
                : file
                  ? "border-forest-300 bg-forest-50/40"
                  : "border-line bg-paper/50 hover:border-forest-300 hover:bg-white")
            }
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv"
              className="sr-only"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setItems(null);
                setResult(null);
                setMsg("");
              }}
            />
            <span className={"grid h-12 w-12 shrink-0 place-items-center rounded-full " + (file ? "bg-forest-900 text-ivory" : "bg-white text-forest-700 ring-1 ring-line")}>
              <Icon name={file ? "check" : "upload"} className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-forest-950">
                {file ? file.name : "Drop an .xlsx or .csv sheet here"}
              </p>
              <p className="mt-1 text-[10.5px] text-muted">
                {file ? `${Math.max(1, Math.round(file.size / 1024))} KB · ready to preview` : "or browse your files — nothing is saved until you confirm."}
              </p>
            </div>
            {file && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setFile(null);
                  setItems(null);
                  setResult(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted/60 transition hover:bg-rose-50 hover:text-rose-600"
                aria-label="Remove file"
              >
                <Icon name="close" className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          <button
            onClick={preview}
            disabled={busy !== null}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-[11.5px] font-semibold text-ivory shadow-[0_14px_28px_-18px_rgba(7,59,42,.9)] transition hover:bg-forest-950 disabled:pointer-events-none disabled:opacity-55"
          >
            {busy === "preview" ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.4px] border-ivory/30 border-t-ivory" />
            ) : (
              <Icon name="eye" className="h-4 w-4" />
            )}
            {busy === "preview" ? "Reading…" : "Preview changes"}
          </button>
        </div>

        {msg && (
          <div className="mx-6 mb-5 flex items-center gap-2.5 rounded-xl border border-line bg-paper/70 px-4 py-3 text-[11.5px] text-muted">
            {busy ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border border-forest-300 border-t-forest-800" />
            ) : (
              <Icon name="alert" className="h-4 w-4 text-amber-600" />
            )}
            {msg}
          </div>
        )}
      </div>

      {result && (
        <div className="overflow-hidden rounded-2xl border border-emerald-200/80 bg-emerald-50/70 animate-rise-1">
          <div className="flex items-start gap-3 p-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-600 text-white shadow-sm">
              <Icon name="check" className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-[18px] text-emerald-900">Import complete</p>
              <p className="mt-1 text-[11.5px] text-emerald-800/80">
                Created {result.created} · Updated {result.updated} · Skipped {result.skipped}
              </p>
              {result.failed?.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-[11px] text-rose-700">
                  {result.failed.map((f: string) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {items && (
        <div className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-6 py-5">
            <div>
              <p className="eyebrow">Review</p>
              <h2 className="mt-1 text-[18px] text-forest-950">Preview before saving</h2>
            </div>
            <div className="flex flex-wrap gap-2 text-[9.5px] font-bold uppercase tracking-[0.08em]">
              {["new", "update", "same", "error"].map((a) => (
                <span key={a} className={"rounded-full px-2.5 py-1 " + badge[a]}>
                  {a}: {count(a)}
                </span>
              ))}
            </div>
          </div>

          <div className="max-h-[480px] overflow-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 text-left">
                <tr>{["Row", "Asset ID", "Action", "Details"].map((h) => <th key={h}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {items.map((i, k) => (
                  <tr key={k} className="align-top">
                    <td className="text-[11px] text-muted">{i.row}</td>
                    <td className="font-semibold text-forest-800">{i.asset_code}</td>
                    <td>
                      <span className={"inline-flex rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] " + badge[i.action]}>
                        {i.action}
                      </span>
                    </td>
                    <td className="max-w-md text-[10.5px]">
                      {i.errors.map((e: string) => (
                        <div key={e} className="text-rose-700">{e}</div>
                      ))}
                      {i.changes.map((c: any) => (
                        <div key={c.field} className="flex flex-wrap gap-x-1.5 py-0.5 text-muted">
                          <b className="font-semibold text-ink">{c.field.replace("spec:", "")}:</b>
                          <span className="line-through decoration-rose-300/70">{String(c.from ?? "—")}</span>
                          <span>→</span>
                          <span className="text-emerald-800">{String(c.to)}</span>
                        </div>
                      ))}
                      {i.action === "new" && <span className="text-emerald-700">A new asset will be created.</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/80 bg-paper/40 px-6 py-4">
            <p className="max-w-xl text-[9.5px] leading-relaxed text-muted/70">
              Every change is recorded in the audit log. Location changes are saved as transfer history. Rows with errors are skipped.
            </p>
            <button
              onClick={apply}
              disabled={busy !== null || !todo}
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-[11.5px] font-semibold text-ivory transition hover:bg-forest-950 disabled:pointer-events-none disabled:opacity-45"
            >
              {busy === "apply" ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.4px] border-ivory/30 border-t-ivory" />
              ) : (
                <Icon name="check" className="h-4 w-4" />
              )}
              Apply {todo} change{todo === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
