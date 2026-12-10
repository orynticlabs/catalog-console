import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const SESSION_COOKIE = "catalog_console_session";

/**
 * Two session modes:
 * - Default (no "remember me"): a 60-minute IDLE timeout. The cookie itself carries no
 *   Max-Age (a browser-session cookie — gone when the browser is fully closed), and the
 *   JWT inside it is reissued with a fresh 60-minute expiry on every authenticated
 *   `/dashboard` request (see proxy.ts) — so activity keeps it alive, but 60 minutes of
 *   silence expires the token and the next request is treated as signed out.
 * - "Keep me signed in for 7 days": a flat 7-day window from login, not idle-based, with a
 *   persistent cookie (Max-Age set).
 */
const IDLE_TIMEOUT_SECONDS = 60 * 60; // 60 minutes
const REMEMBER_ME_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET env var is not set");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  email: string;
  name: string | null;
  avatarUrl: string | null;
  role: "admin";
  rememberMe: boolean;
};

export async function signSessionToken(
  payload: SessionPayload,
  durationSeconds: number
) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${durationSeconds}s`)
    .sign(getSecretKey());
}

export async function createSession(
  payload: Omit<SessionPayload, "rememberMe">,
  { rememberMe = false }: { rememberMe?: boolean } = {}
) {
  const durationSeconds = rememberMe
    ? REMEMBER_ME_SECONDS
    : IDLE_TIMEOUT_SECONDS;
  const token = await signSessionToken({ ...payload, rememberMe }, durationSeconds);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Persistent only for "remember me" — otherwise a browser-session cookie (no maxAge),
    // so it's cleared when the browser itself is closed, not just an idle tab.
    ...(rememberMe ? { maxAge: durationSeconds } : {}),
  });
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * Credential source: OryCMS's own login API (the OrynticLabs admin panel).
 * Catalog Console has no user store of its own — a user is an admin here
 * iff OryCMS's `/api/orycms/auth/login` accepts the same email/password.
 */
type OryCMSLoginResponse =
  | {
      success: true;
      data: {
        userId: string;
        email: string;
        name?: string | null;
        avatarUrl?: string | null;
      };
    }
  | { success: false; error: { code: string; message: string } };

export type CredentialCheckResult =
  | { ok: true; email: string; name: string | null; avatarUrl: string | null }
  | { ok: false; message: string };

export async function verifyCredentialsWithOryCMS(
  email: string,
  password: string
): Promise<CredentialCheckResult> {
  const baseUrl = process.env.ORYCMS_APP_URL;
  if (!baseUrl) {
    throw new Error("ORYCMS_APP_URL env var is not set");
  }

  let response: Response;
  try {
    response = await fetch(
      `${baseUrl.replace(/\/+$/, "")}/api/orycms/auth/login`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        cache: "no-store",
      }
    );
  } catch {
    return {
      ok: false,
      message:
        "Could not reach the OrynticLabs admin service. Please try again shortly.",
    };
  }

  let json: OryCMSLoginResponse;
  try {
    json = await response.json();
  } catch {
    return {
      ok: false,
      message: "Unexpected response from the OrynticLabs admin service.",
    };
  }

  if (json.success) {
    return {
      ok: true,
      email: json.data.email,
      name: json.data.name ?? null,
      avatarUrl: json.data.avatarUrl ?? null,
    };
  }

  const friendlyMessage: Record<string, string> = {
    INVALID_CREDENTIALS: "Invalid email or password.",
    ACCOUNT_INACTIVE: "This OrynticLabs account is not active.",
    VALIDATION_ERROR: "Email and password are required.",
  };

  return {
    ok: false,
    message:
      friendlyMessage[json.error.code] ??
      json.error.message ??
      "Sign-in failed.",
  };
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export { IDLE_TIMEOUT_SECONDS };
