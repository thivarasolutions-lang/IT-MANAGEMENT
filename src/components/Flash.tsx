import { Icon } from "./Icon";

export default function Flash({ sp }: { sp: { ok?: string; err?: string } }) {
  if (sp.err)
    return (
      <div role="alert" className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200/80 bg-rose-50/85 px-4 py-3 text-[12px] text-rose-800 shadow-[0_10px_24px_-22px_rgba(190,18,60,.5)] animate-fade">
        <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="leading-relaxed">{sp.err}</p>
      </div>
    );
  if (sp.ok)
    return (
      <div role="status" className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/85 px-4 py-3 text-[12px] text-emerald-800 shadow-[0_10px_24px_-22px_rgba(5,150,105,.4)] animate-fade">
        <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="leading-relaxed">{sp.ok}</p>
      </div>
    );
  return null;
}
