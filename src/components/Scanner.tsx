"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { inp, btn } from "@/lib/ui";

function open(text: string) {
  const t = text.trim();
  if (!t) return;
  try {
    const u = new URL(t);
    // QR label contains the asset link: only the path is used, so we always stay on this site.
    if (u.pathname.startsWith("/assets/")) {
      window.location.href = u.pathname;
      return;
    }
  } catch {}
  window.location.href = "/assets/find?code=" + encodeURIComponent(t);
}

export default function Scanner() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  const [on, setOn] = useState(false);
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");

  function stop() {
    if (timer.current) window.clearInterval(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setOn(false);
  }
  useEffect(() => stop, []);

  async function start() {
    setMsg("");
    const BD = (window as any).BarcodeDetector;
    if (!navigator.mediaDevices?.getUserMedia || !BD) {
      setMsg("This browser cannot scan inside the page. Use your phone's normal camera app to scan the QR label, or type / scan the code below.");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      stream.current = s;
      setOn(true);
      requestAnimationFrame(async () => {
        const v = video.current;
        if (!v) return;
        v.srcObject = s;
        await v.play().catch(() => {});
        const det = new BD({ formats: ["qr_code", "code_128", "code_39", "ean_13", "ean_8", "upc_a", "itf", "data_matrix"] });
        timer.current = window.setInterval(async () => {
          try {
            const r = await det.detect(v);
            if (r.length) {
              stop();
              open(r[0].rawValue);
            }
          } catch {}
        }, 300);
      });
    } catch {
      setMsg("Camera permission was blocked. Allow the camera for this site (it needs https or localhost), or type the code below.");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="surface p-6">
        <p className="eyebrow">Camera</p>
        <h2 className="mt-1 text-[19px] text-forest-950">Scan a QR label or barcode</h2>
        <div className="mt-4 overflow-hidden rounded-2xl bg-forest-950/90">
          <video ref={video} playsInline muted className={on ? "aspect-square w-full object-cover" : "hidden"} />
          {!on && (
            <div className="grid aspect-square place-items-center text-ivory/60">
              <Icon name="search" className="h-10 w-10" />
            </div>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          {on ? (
            <button type="button" onClick={stop} className={btn}>Stop camera</button>
          ) : (
            <button type="button" onClick={start} className={btn}>Start camera</button>
          )}
        </div>
        {msg && <p className="mt-3 text-[11.5px] leading-relaxed text-rose-700">{msg}</p>}
      </div>

      <div className="surface p-6">
        <p className="eyebrow">Type or use a barcode gun</p>
        <h2 className="mt-1 text-[19px] text-forest-950">Enter the asset ID</h2>
        <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
          A USB barcode scanner types the code for you — just click the box and scan, then it opens automatically.
        </p>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            open(code);
          }}
        >
          <input
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="e.g. LAB2-PC-001"
            className={inp}
          />
          <button className={btn}>Open</button>
        </form>
      </div>
    </div>
  );
}
