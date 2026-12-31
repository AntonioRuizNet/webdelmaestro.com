import { NextResponse } from "next/server";

// Content paths with a trailing slash go straight to pages/[...slug].js, which decides
// the final destination (category, article without slash or old URL) in a single hop.
// Redirecting here first would chain two 308 redirects. Only real pages and files are
// handled by this middleware.
const explicitPages = new Set(["api", "generador", "buscar", "cursos", "login", "register", "forgot-password", "reset-password", "aviso-legal", "politica-de-cookies", "politica-de-privacidad", "sitemap.xml", "404"]);

export function middleware(request) {
  const url = request.nextUrl.clone();
  const path = url.pathname;
  const headers = new Headers(request.headers);
  headers.set("x-wdm-trailing-slash", path.endsWith("/") ? "1" : "0");
  if (path === "/" || !path.endsWith("/") || path.startsWith("/_next/")) return NextResponse.next({ request: { headers } });
  const trimmed = path.replace(/\/+$/, "");
  const parts = trimmed.split("/").filter(Boolean);
  if (explicitPages.has(parts[0]) || parts.at(-1)?.includes(".")) {
    const destination = new URL(request.url);
    destination.pathname = trimmed;
    return NextResponse.redirect(destination, 308);
  }
  return NextResponse.next({ request: { headers } });
}
