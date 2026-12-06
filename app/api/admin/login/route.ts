import { NextResponse } from "next/server";
import {
  verifyAdminCredentials,
  createAdminSession,
  getAdminCookieOptions,
  ADMIN_COOKIE_NAME,
} from "@/lib/adminAuth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    const requestOrigin = new URL(request.url).origin;

    if (!origin || origin !== requestOrigin) {
      return NextResponse.json(
        { error: "Requête non autorisée." },
        { status: 403 }
      );
    }

    const contentType =
      request.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      return NextResponse.json(
        { error: "Format non autorisé." },
        { status: 415 }
      );
    }

    const body = await request.json();

    if (
      !body ||
      typeof body.username !== "string" ||
      typeof body.password !== "string" ||
      body.username.length > 256 ||
      body.password.length > 1024
    ) {
      return NextResponse.json(
        { error: "Identifiants invalides." },
        { status: 400 }
      );
    }

    const valid = await verifyAdminCredentials(
      body.username,
      body.password
    );

    if (!valid) {
      return NextResponse.json(
        { error: "Identifiants incorrects." },
        {
          status: 401,
          headers: {
            "Cache-Control": "no-store",
          },
        }
      );
    }

    const session = createAdminSession();

    const response = NextResponse.json(
      { success: true },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    response.cookies.set(
      ADMIN_COOKIE_NAME,
      session,
      getAdminCookieOptions()
    );

    return response;
  } catch {
    return NextResponse.json(
      { error: "Connexion indisponible." },
      { status: 500 }
    );
  }
}