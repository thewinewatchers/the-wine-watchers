import { NextResponse, type NextRequest } from "next/server";

import {
  ADMIN_COOKIE_NAME,
  verifyAdminSession,
} from "@/lib/adminAuth";

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // ==========================================
  // PROTECTION DE L'ADMINISTRATION
  // ==========================================

  const isAdminPage =
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  const isAdminApi =
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/");

  if (isAdminPage || isAdminApi) {
    const session = request.cookies.get(
      ADMIN_COOKIE_NAME
    )?.value;

    const authenticated = verifyAdminSession(session);

    // Page de connexion administrateur
    if (pathname === "/admin/login") {
      if (authenticated) {
        const url = request.nextUrl.clone();
        url.pathname = "/admin";
        url.search = "";

        return NextResponse.redirect(url);
      }

      const response = NextResponse.next();
      response.headers.set("Cache-Control", "no-store");
      return response;
    }

    // API de connexion accessible sans session
    if (pathname === "/api/admin/login") {
      return NextResponse.next();
    }

    // Blocage des accès non authentifiés
    if (!authenticated) {
      if (isAdminApi) {
        return NextResponse.json(
          { error: "Authentification administrateur requise." },
          {
            status: 401,
            headers: {
              "Cache-Control": "no-store",
            },
          }
        );
      }

      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      url.searchParams.set(
        "next",
        request.nextUrl.pathname + request.nextUrl.search
      );

      const response = NextResponse.redirect(url);
      response.headers.set("Cache-Control", "no-store");

      return response;
    }

    // Protection des opérations administratives
    // contre les requêtes intersites
    if (
      !["GET", "HEAD", "OPTIONS"].includes(request.method)
    ) {
      const origin = request.headers.get("origin");

      if (!origin || origin !== request.nextUrl.origin) {
        return NextResponse.json(
          { error: "Origine de la requête non autorisée." },
          { status: 403 }
        );
      }
    }

    const response = NextResponse.next();

    response.headers.set("Cache-Control", "no-store");
    response.headers.set(
      "X-Robots-Tag",
      "noindex, nofollow"
    );

    return response;
  }

  // ==========================================
  // EXCLUSIONS EXISTANTES
  // ==========================================

  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/images/") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  // ==========================================
  // REDIRECTIONS SEO EXISTANTES
  // ==========================================

  if (pathname.startsWith("/vin/") || pathname.startsWith("/vins/")) {
    const url = request.nextUrl.clone();
    url.pathname = "/boutique/bordeaux";
    return NextResponse.redirect(url, 308);
  }

  if (
    pathname === "/primeurs" ||
    pathname === "/primeurs-2025" ||
    pathname === "/bordeaux-primeurs" ||
    pathname === "/boutique/bordeaux-primeurs"
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/boutique/primeurs-2025";
    return NextResponse.redirect(url, 308);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey) {
    const queryUrl =
      `${supabaseUrl}/rest/v1/redirects` +
      `?source_path=eq.${encodeURIComponent(pathname)}` +
      `&active=eq.true` +
      `&select=destination_path,permanent` +
      `&limit=1`;

    const response = await fetch(queryUrl, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      cache: "no-store",
    });

    if (response.ok) {
      const data = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        const redirect = data[0];

        if (
          redirect.destination_path &&
          redirect.destination_path !== pathname
        ) {
          const url = request.nextUrl.clone();
          url.pathname = redirect.destination_path;

          return NextResponse.redirect(
            url,
            redirect.permanent ? 308 : 307
          );
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/admin/:path*",
    "/((?!api|_next|images|favicon.ico).*)",
  ],
};