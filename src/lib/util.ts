export function locLabel(l: any): string {
  if (!l) return "-";
  const b = Array.isArray(l.buildings) ? l.buildings[0] : l.buildings;
  return `${b?.name ?? ""} / ${l.lab_name || l.room_number || "Room"}`.replace(/^ \/ /, "");
}
export const inr = (n: any) =>
  n == null || n === "" ? "—" : "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const one = (x: any) => (Array.isArray(x) ? x[0] : x);
export const prettyStatus = (s: string) => String(s ?? "").replace(/_/g, " ");
