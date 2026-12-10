"use server";

import { redirect } from "next/navigation";
import { createSession, verifyCredentialsWithOryCMS } from "@/lib/auth";

export type LoginResult = { error: string } | void;

export async function login(
  _prevState: LoginResult,
  formData: FormData
): Promise<LoginResult> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");
  const rememberMe = formData.get("rememberMe") === "1";

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  let result;
  try {
    result = await verifyCredentialsWithOryCMS(email, password);
  } catch {
    return {
      error: "Server is misconfigured. Check the ORYCMS_APP_URL env var.",
    };
  }

  if (!result.ok) {
    return { error: result.message };
  }

  await createSession(
    {
      email: result.email,
      name: result.name,
      avatarUrl: result.avatarUrl,
      role: "admin",
    },
    { rememberMe }
  );
  redirect(next.startsWith("/") ? next : "/dashboard");
}
