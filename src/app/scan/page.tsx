import Shell from "@/components/Shell";
import Scanner from "@/components/Scanner";
import { PageHead } from "@/lib/ui";

export default async function Scan({ searchParams }: { searchParams: Promise<{ notfound?: string }> }) {
  const { notfound } = await searchParams;
  return (
    <Shell>
      <PageHead
        eyebrow="Quick access"
        title="Scan an asset"
        description="Scan the QR label on a computer, monitor or printer to see its problems, fixes and full history — and report a new problem."
      />
      {notfound && (
        <p className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-800">
          No asset found for “{notfound}”. Check the code and try again.
        </p>
      )}
      <Scanner />
    </Shell>
  );
}
