import Shell from "@/components/Shell";
import { ctx } from "@/lib/auth";
import { PageHead } from "@/lib/ui";
import { Icon, type IconName } from "@/components/Icon";

const R: { key: string; title: string; desc: string; icon: IconName }[] = [
  { key: "assets", title: "Complete asset register", desc: "All assets with location, status and warranty.", icon: "assets" },
  { key: "faulty", title: "Faulty / under maintenance", desc: "Assets that need attention right now.", icon: "alert" },
  { key: "warranty", title: "Warranty expiry", desc: "Expiring in 90 days or already expired.", icon: "clock" },
  { key: "tickets", title: "Tickets & maintenance", desc: "All complaints with status and cost.", icon: "wrench" },
  { key: "cost", title: "Maintenance cost", desc: "Cost per completed ticket.", icon: "rupee" },
  { key: "stock", title: "Component stock", desc: "Current stock against minimum levels.", icon: "boxes" },
  { key: "consumption", title: "Stock consumption", desc: "Purchase, issue and return history.", icon: "transfer" },
  { key: "purchases", title: "Purchase requests", desc: "Approved, rejected and pending requests.", icon: "cart" },
  { key: "transfers", title: "Asset transfers", desc: "Location change history.", icon: "transfer" },
  { key: "replacements", title: "Component replacements", desc: "Old versus new components.", icon: "refresh" },
  { key: "bills", title: "Bills & invoices", desc: "All uploaded documents and amounts.", icon: "receipt" },
];

export default async function Reports() {
  const c = await ctx();

  return (
    <Shell>
      <PageHead
        eyebrow="Intelligence"
        title="Reports"
        description="Download a considered view of the estate as Excel or CSV. You only receive data you are permitted to see."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="file" className="h-3 w-3" />
            PDF: export from Excel
          </span>
        }
      />

      <div className="stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {R.map((r) => (
          <div key={r.key} className="surface group relative flex flex-col overflow-hidden p-5 transition-all duration-150 ease-silk hover:-translate-y-1 hover:border-gold-300/50 hover:shadow-lift">
            <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-gold-200/20 blur-2xl transition group-hover:bg-gold-300/25" />
            <div className="relative flex items-start justify-between gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest-50 text-forest-800 ring-1 ring-forest-100 transition duration-150 group-hover:bg-forest-900 group-hover:text-ivory">
                <Icon name={r.icon} className="h-[17px] w-[17px]" />
              </span>
              <span className="text-[8.5px] font-bold uppercase tracking-[0.18em] text-muted/40">XLSX · CSV</span>
            </div>
            <h2 className="relative mt-4 text-[17px] leading-snug text-forest-950">{r.title}</h2>
            <p className="relative mt-1.5 flex-1 text-[11.5px] leading-relaxed text-muted">{r.desc}</p>
            <div className="relative mt-4 flex items-center gap-2 border-t border-line/80 pt-4">
              <a
                href={`/api/report?type=${r.key}&format=xlsx`}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-forest-900 px-3 py-2 text-[10.5px] font-semibold text-ivory transition hover:bg-forest-950"
              >
                <Icon name="download" className="h-3.5 w-3.5" />
                Excel
              </a>
              <a
                href={`/api/report?type=${r.key}&format=csv`}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-white/70 px-3 py-2 text-[10.5px] font-semibold text-forest-900 transition hover:border-forest-200 hover:bg-white"
              >
                CSV
              </a>
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}
