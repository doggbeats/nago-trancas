import { NextResponse, type NextRequest } from "next/server";

const ADMIN_COOKIE = "agenda_admin";
const CLIENT_COOKIE = "agenda_client";

/**
 * Proteção de borda: evita que páginas protegidas comecem a renderizar (streaming)
 * antes da checagem de sessão, garantindo um redirect HTTP real para visitantes
 * anônimos. A validação completa do token continua nos layouts e server actions.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!request.cookies.has(ADMIN_COOKIE)) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  if (pathname === "/perfil" || pathname.startsWith("/perfil/")) {
    if (!request.cookies.has(CLIENT_COOKIE)) {
      const url = request.nextUrl.clone();
      url.pathname = "/minha-conta";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/perfil", "/perfil/:path*"],
};
