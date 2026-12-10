import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
import {
  SESSION_COOKIE_NAME,
  IDLE_TIMEOUT_SECONDS,
  signSessionToken,
  type SessionPayload,
} from "@/lib/auth";

async function verifySession(
  request: NextRequest
): Promise<SessionPayload | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const secret = process.env.SESSION_SECRET;
  if (!secret) return null;

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySession(request);
  const isAuthed = !!session;

  if (pathname.startsWith("/dashboard") && !isAuthed) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname === "/login" && isAuthed) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const response = NextResponse.next();

  // Sliding idle timeout: every authenticated dashboard request for a non-"remember me"
  // session reissues the token with a fresh 60-minute expiry, so activity keeps the admin
  // signed in but 60 minutes of silence lets the token expire on its own. "Remember me"
  // sessions are a flat 7-day window from login and are never slid.
  if (isAuthed && session && !session.rememberMe && pathname.startsWith("/dashboard")) {
    const refreshed = await signSessionToken(session, IDLE_TIMEOUT_SECONDS);
    response.cookies.set(SESSION_COOKIE_NAME, refreshed, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      // No maxAge — stays a browser-session cookie even after refresh.
    });
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
