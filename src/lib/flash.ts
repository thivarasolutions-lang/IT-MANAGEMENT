import { redirect } from "next/navigation";
export function fail(path: string, e: { message: string }): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}err=${encodeURIComponent(e.message)}`);
}
export function done(path: string, msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}ok=${encodeURIComponent(msg)}`);
}
