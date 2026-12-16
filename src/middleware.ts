import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const path = req.nextUrl.pathname;
  if (path.startsWith("/login")) return res;

  const toLogin = () => {
    const u = new URL("/login", req.url);
    const next = path + req.nextUrl.search;
    if (path !== "/" && path !== "/dashboard") u.searchParams.set("next", next);
    return NextResponse.redirect(u);
  };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return toLogin();

  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (c: { name: string; value: string; options?: any }[]) => {
        res = NextResponse.next({ request: req });
        c.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // getClaims() checks the token locally (no round-trip to Supabase on every click).
  const { data } = await sb.auth.getClaims();
  if (!data?.claims) return toLogin();
  return res;
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|icon\\.png|icon\\.svg|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|woff2?)$).*)"],
};
