import Shell from "@/components/Shell";
import ImportClient from "@/components/ImportClient";
import { PageHead } from "@/lib/ui";
import { Icon } from "@/components/Icon";

export default function ImportPage() {
  return (
    <Shell>
      <PageHead
        eyebrow="Data"
        title="Import from Excel / CSV"
        description="Bring a whole sheet into the register. You will see a considered preview before anything is saved."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3.5 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
            <Icon name="shield" className="h-3 w-3" />
            Preview before commit
          </span>
        }
      />
      <ImportClient />
    </Shell>
  );
}
