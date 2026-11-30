import { NextResponse } from "next/server";

// Single-segment paths may be dynamic categories; their redirects are decided
// by getServerSideProps after resolving existing articles and categories.
const explicitPages = new Set(["api", "generador", "buscar", "login", "register", "forgot-password", "reset-password", "aviso-legal", "politica-de-cookies", "politica-de-privacidad", "sitemap.xml", "404"]);

export function middleware(request) {
  const url = request.nextUrl.clone();
  const path = url.pathname;
  const headers = new Headers(request.headers);
  headers.set("x-wdm-trailing-slash", path.endsWith("/") ? "1" : "0");
  if (path === "/" || !path.endsWith("/") || path.startsWith("/_next/")) return NextResponse.next({ request: { headers } });
  const trimmed = path.replace(/\/+$/, "");
  const parts = trimmed.split("/").filter(Boolean);
  if (parts.length > 1 || explicitPages.has(parts[0]) || parts[0]?.includes(".")) {
    const destination = new URL(request.url);
    destination.pathname = trimmed;
    return NextResponse.redirect(destination, 308);
  }
  return NextResponse.next({ request: { headers } });
}
