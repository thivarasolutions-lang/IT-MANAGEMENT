import Shell from "@/components/Shell";
import MenuEditor from "@/components/MenuEditor";
import { ctx } from "@/lib/auth";
import { loadNav } from "@/lib/navconfig";
import { DEFAULT_GROUPS, hrefOf } from "@/lib/nav";
import { Denied, PageHead } from "@/lib/ui";

export default async function MenuSettings() {
  const c = await ctx();
  if (!c.isAdmin) return <Shell><Denied /></Shell>;

  const groups = await loadNav(c.sb);
  const { data: cats } = await c.sb.from("asset_categories").select("name").order("name");

  // Places a custom menu item can point to.
  const pages = DEFAULT_GROUPS.flatMap((g) => g.items)
    .filter((i) => !i.query && i.id !== "menu-settings")
    .map((i) => ({ label: i.label, value: hrefOf(i) }));
  const categories = ((cats ?? []) as any[]).map((x) => ({
    label: `Assets: ${x.name}`,
    value: `/assets?cat=${encodeURIComponent(x.name)}`,
  }));

  return (
    <Shell>
      <PageHead
        eyebrow="Administration"
        title="Menu settings"
        description="Rename, reorder, hide or add sidebar menu items. Hiding an item only removes it from the menu; page permissions stay unchanged."
      />
      <MenuEditor initial={groups} targets={[...pages, ...categories]} />
    </Shell>
  );
}
