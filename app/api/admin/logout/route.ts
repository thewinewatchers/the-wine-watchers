import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getAdminCookieOptions,
} from "@/lib/adminAuth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const requestOrigin = new URL(request.url).origin;

  if (!origin || origin !== requestOrigin) {
    return NextResponse.json(
      { error: "Requête non autorisée." },
      { status: 403 }
    );
  }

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
    "",
    {
      ...getAdminCookieOptions(),
      maxAge: 0,
      expires: new Date(0),
    }
  );

  return response;
}