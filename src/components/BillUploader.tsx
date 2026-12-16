"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./Icon";
import { inp } from "@/lib/ui";

type Opt = { id: string; label: string };
type Tone = "info" | "ok" | "err";
const nz = (s: string) => (s === "" ? null : s);
const sizeLabel = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

export default function BillUploader({
  assets,
  locations,
  defaultAssetId = "",
  defaultLocationId = "",
}: {
  assets: Opt[];
  locations: Opt[];
  defaultAssetId?: string;
  defaultLocationId?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [f, setF] = useState({
    doc_type: "invoice",
    bill_no: "",
    vendor_name: "",
    bill_date: "",
    total_amount: "",
    tax_amount: "",
    asset_id: defaultAssetId,
    location_id: defaultLocationId,
    notes: "",
  });
  const [status, setStatus] = useState<{ tone: Tone; text: string } | null>(null);
  const [busy, setBusy] = useState<"scan" | "save" | null>(null);
  const [ai, setAi] = useState<any>(null);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));

  function choose(file: File | null) {
    setFile(file);
    setStatus(null);
    setAi(null);
  }

  async function scan() {
    if (!file) return setStatus({ tone: "err", text: "Choose a PDF first." });
    if (file.size > 4 * 1024 * 1024)
      return setStatus({ tone: "err", text: "AI scan works for PDFs under 4 MB. Please fill the details manually." });
    setBusy("scan");
    setStatus({ tone: "info", text: "Reading the document with AI…" });
    const fd = new FormData();
    fd.append("file", file);
    const r = await fetch("/api/bills/extract", { method: "POST", body: fd });
    const j = await r.json();
    setBusy(null);
    if (!r.ok) return setStatus({ tone: "err", text: j.error || "Scan failed. Please fill the details manually." });
    setAi(j);
    setF((p) => ({
      ...p,
      doc_type: j.doc_type || p.doc_type,
      bill_no: j.bill_no ?? p.bill_no,
      vendor_name: j.vendor_name ?? p.vendor_name,
      bill_date: j.bill_date ?? p.bill_date,
      total_amount: j.total_amount != null ? String(j.total_amount) : p.total_amount,
      tax_amount: j.tax_amount != null ? String(j.tax_amount) : p.tax_amount,
    }));
    setStatus({ tone: "ok", text: "Details filled by AI. Please verify before saving." });
  }

  async function save() {
    if (!file) return setStatus({ tone: "err", text: "Choose a PDF first." });
    if (file.type !== "application/pdf") return setStatus({ tone: "err", text: "Only PDF files are accepted." });
    if (file.size > 10 * 1024 * 1024) return setStatus({ tone: "err", text: "The maximum file size is 10 MB." });
    setBusy("save");
    setStatus({ tone: "info", text: "Saving the document…" });
    const sb = createClient();
    const buf = await file.arrayBuffer();
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf)))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const { data: dup } = await sb.from("bills").select("id,bill_no").eq("file_hash", hash).maybeSingle();
    if (dup) {
      setBusy(null);
      return setStatus({ tone: "err", text: "This exact PDF is already saved — duplicate blocked." });
    }
    let location_id = f.location_id;
    if (f.asset_id && !location_id) {
      const { data: a } = await sb.from("assets").select("location_id").eq("id", f.asset_id).maybeSingle();
      location_id = (a as any)?.location_id ?? "";
    }
    const path = `${crypto.randomUUID()}.pdf`;
    const up = await sb.storage.from("bills").upload(path, file, { contentType: "application/pdf" });
    if (up.error) {
      setBusy(null);
      return setStatus({ tone: "err", text: "Upload failed: " + up.error.message });
    }
    const { error } = await sb.from("bills").insert({
      doc_type: f.doc_type,
      bill_no: nz(f.bill_no),
      vendor_name: nz(f.vendor_name),
      bill_date: nz(f.bill_date),
      total_amount: nz(f.total_amount),
      tax_amount: nz(f.tax_amount),
      asset_id: nz(f.asset_id),
      location_id: nz(location_id),
      notes: nz(f.notes),
      file_path: path,
      file_name: file.name,
      file_size: file.size,
      file_hash: hash,
      ai_extracted: ai,
    });
    if (error) {
      await sb.storage.from("bills").remove([path]);
      setBusy(null);
      return setStatus({ tone: "err", text: "Save failed: " + error.message });
    }
    setBusy(null);
    setStatus({ tone: "ok", text: "Bill saved to the register." });
    setFile(null);
    setAi(null);
    if (inputRef.current) inputRef.current.value = "";
    setF((p) => ({ ...p, bill_no: "", vendor_name: "", bill_date: "", total_amount: "", tax_amount: "", notes: "" }));
    router.refresh();
  }

  const statusStyles: Record<Tone, string> = {
    info: "border-sky-200/70 bg-sky-50/80 text-sky-800",
    ok: "border-emerald-200/70 bg-emerald-50/80 text-emerald-800",
    err: "border-rose-200/70 bg-rose-50/80 text-rose-800",
  };
  const statusIcon = { info: "sparkles" as const, ok: "check" as const, err: "alert" as const };

  return (
    <div className="surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/80 px-6 py-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-50 text-gold-600 ring-1 ring-gold-200/70">
            <Icon name="receipt" className="h-[17px] w-[17px]" />
          </span>
          <div>
            <p className="eyebrow">Document intake</p>
            <h2 className="mt-1 text-[18px] text-forest-950">Upload a bill, invoice or quotation</h2>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/70 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
          <Icon name="file" className="h-3 w-3" />
          PDF · up to 10 MB
        </span>
      </div>

      <div className="grid gap-6 p-6 lg:grid-cols-[264px_1fr]">
        <div className="space-y-3">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const dropped = e.dataTransfer.files?.[0] ?? null;
              if (dropped) choose(dropped);
            }}
            className={
              "group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-7 text-center transition-all duration-150 " +
              (dragging
                ? "border-gold-400 bg-gold-50/70 shadow-[0_0_0_4px_rgba(192,154,78,.12)]"
                : file
                  ? "border-forest-300 bg-forest-50/40"
                  : "border-line bg-paper/50 hover:border-forest-300 hover:bg-white")
            }
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(e) => choose(e.target.files?.[0] ?? null)}
            />
            {file ? (
              <>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-forest-900 text-ivory shadow-sm">
                  <Icon name="check" className="h-5 w-5" />
                </span>
                <p className="mt-3 max-w-full truncate px-1 text-[11.5px] font-semibold text-forest-950">{file.name}</p>
                <p className="mt-1 text-[10px] text-muted">{sizeLabel(file.size)} · ready to save</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    choose(null);
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                  className="mt-2.5 inline-flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted/70 transition hover:text-rose-600"
                >
                  <Icon name="close" className="h-3 w-3" />
                  Remove
                </button>
              </>
            ) : (
              <>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-forest-700 shadow-sm ring-1 ring-line transition group-hover:-translate-y-0.5 group-hover:shadow-soft">
                  <Icon name="upload" className="h-5 w-5" />
                </span>
                <p className="mt-3 text-[11.5px] font-semibold text-forest-950">Drop your PDF here</p>
                <p className="mt-1 text-[10px] leading-relaxed text-muted">
                  or <span className="font-semibold text-forest-700 underline decoration-gold-400/60 underline-offset-2">browse files</span>
                </p>
              </>
            )}
          </label>

          <button
            type="button"
            onClick={scan}
            disabled={busy !== null || !file}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gold-300/80 bg-gold-50 px-4 py-2.5 text-[11px] font-semibold text-gold-700 transition-all duration-150 hover:-translate-y-0.5 hover:bg-gold-100 hover:shadow-soft disabled:pointer-events-none disabled:opacity-45"
          >
            {busy === "scan" ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.4px] border-gold-400 border-t-gold-700" />
            ) : (
              <Icon name="sparkles" className="h-4 w-4" />
            )}
            {busy === "scan" ? "Reading document…" : "Scan & auto-fill with AI"}
          </button>
          <p className="px-1 text-[9.5px] leading-relaxed text-muted/65">
            AI scanning reads PDFs under 4 MB. You can always enter the details manually — every field is verified before saving.
          </p>
        </div>

        <div className="min-w-0">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <select className={inp} value={f.doc_type} onChange={(e) => set("doc_type", e.target.value)} aria-label="Document type">
              <option value="invoice">Invoice</option>
              <option value="quotation">Quotation</option>
              <option value="bill">Bill</option>
            </select>
            <input className={inp} placeholder="Bill / invoice number" aria-label="Bill or invoice number" value={f.bill_no} onChange={(e) => set("bill_no", e.target.value)} />
            <input className={inp} placeholder="Vendor / supplier" aria-label="Vendor or supplier" value={f.vendor_name} onChange={(e) => set("vendor_name", e.target.value)} />
            <input className={inp} type="date" value={f.bill_date} onChange={(e) => set("bill_date", e.target.value)} aria-label="Bill date" />
            <input className={inp} type="number" placeholder="Total amount ₹" aria-label="Total amount in rupees" value={f.total_amount} onChange={(e) => set("total_amount", e.target.value)} />
            <input className={inp} type="number" placeholder="Tax / GST ₹" aria-label="Tax or GST in rupees" value={f.tax_amount} onChange={(e) => set("tax_amount", e.target.value)} />
            <select className={inp} value={f.asset_id} onChange={(e) => set("asset_id", e.target.value)} aria-label="Linked asset">
              <option value="">Link to asset (optional)</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>{a.label}</option>
              ))}
            </select>
            <select className={inp} value={f.location_id} onChange={(e) => set("location_id", e.target.value)} aria-label="Location">
              <option value="">Location (optional)</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>
            <input className={inp} placeholder="Notes" aria-label="Notes" value={f.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/80 pt-4">
            <p className="flex items-center gap-1.5 text-[9.5px] uppercase tracking-[0.1em] text-muted/60">
              <Icon name="lock" className="h-3 w-3" />
              Stored privately · duplicate protected
            </p>
            <button
              type="button"
              onClick={save}
              disabled={busy !== null}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-forest-900 px-5 py-2.5 text-[11.5px] font-semibold text-ivory shadow-[0_12px_26px_-18px_rgba(7,59,42,.9)] transition-all duration-150 hover:-translate-y-0.5 hover:bg-forest-950 disabled:pointer-events-none disabled:opacity-55"
            >
              {busy === "save" ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-[1.4px] border-ivory/30 border-t-ivory" />
              ) : (
                <Icon name="check" className="h-4 w-4" />
              )}
              {busy === "save" ? "Saving…" : "Save bill"}
            </button>
          </div>
        </div>
      </div>

      {status && (
        <div className={"mx-6 mb-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[11.5px] animate-fade " + statusStyles[status.tone]}>
          <Icon name={statusIcon[status.tone]} className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="leading-relaxed">{status.text}</p>
        </div>
      )}
    </div>
  );
}
