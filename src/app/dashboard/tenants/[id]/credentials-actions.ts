"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { consoleDb } from "@/lib/console-db";
import { issueApiCredential, revokeApiCredential } from "@/lib/api-credentials";
import { getStaffRole, canWrite, inScope } from "@/lib/console-rbac";

export type IssueCredentialFormResult = { error: string } | { rawToken: string } | void;
export type RevokeCredentialFormResult = { error: string } | void;

const KNOWN_SCOPES = ["frontstore:menu:read", "frontstore:orders:create"];

export async function issueCredentialAction(
  _prev: IssueCredentialFormResult,
  formData: FormData
): Promise<IssueCredentialFormResult> {
  const session = await getSession();
  const tenantId = String(formData.get("tenantId") ?? "");
  const label = String(formData.get("label") ?? "").trim();
  const scopes = KNOWN_SCOPES.filter((scope) => formData.get(`scope:${scope}`) === "1");
  const expiresAtRaw = String(formData.get("expiresAt") ?? "");

  if (!label) return { error: "Label is required." };
  if (scopes.length === 0) return { error: "Choose at least one scope." };

  const tenant = await consoleDb.tenant.findUnique({ where: { id: tenantId }, include: { product: true } });
  if (!tenant) return { error: "Tenant not found." };

  const staff = await getStaffRole(session?.email);
  if (!canWrite(staff) || !inScope(staff, tenant.productId)) {
    return { error: "You don't have permission to issue credentials for this tenant." };
  }

  const result = await issueApiCredential({
    tenantId: tenant.id,
    productId: tenant.productId,
    product: tenant.product,
    externalTenantId: tenant.externalTenantId,
    label,
    scopes,
    expiresAt: expiresAtRaw ? new Date(expiresAtRaw) : null,
    actorEmail: session?.email ?? null,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/dashboard/tenants/${tenant.id}`);
  return { rawToken: result.rawToken };
}

export async function revokeCredentialAction(
  _prev: RevokeCredentialFormResult,
  formData: FormData
): Promise<RevokeCredentialFormResult> {
  const session = await getSession();
  const credentialId = String(formData.get("credentialId") ?? "");
  const tenantId = String(formData.get("tenantId") ?? "");

  const credential = await consoleDb.apiCredential.findUnique({ where: { id: credentialId }, include: { tenant: true } });
  if (!credential) return { error: "Credential not found." };

  const staff = await getStaffRole(session?.email);
  if (!canWrite(staff) || !inScope(staff, credential.tenant.productId)) {
    return { error: "You don't have permission to revoke this credential." };
  }

  const result = await revokeApiCredential({ credentialId, actorEmail: session?.email ?? null });
  if (!result.ok) return { error: result.error };

  revalidatePath(`/dashboard/tenants/${tenantId}`);
}
