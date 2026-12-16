"use client";
export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl bg-forest-900 px-4 py-2.5 text-[12px] font-semibold text-ivory hover:bg-forest-950"
    >
      Print labels
    </button>
  );
}
