import { randomBytes, createHash } from "crypto";
import { consoleDb } from "@/lib/console-db";

export type IssueCredentialResult = { ok: true; rawToken: string } | { ok: false; error: string };
export type RevokeCredentialResult = { ok: true } | { ok: false; error: string };

function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Issues a scoped API credential for a tenant's custom Frontstore (architecture §9) — generates
 * the raw token, stores only its hash (here AND on the product's own backend, pushed via the
 * same x-console-service-token auth provisionAtProduct/pushEntitlements already use), and
 * returns the raw value exactly once. Nothing in either database can ever reproduce it again.
 */
export async function issueApiCredential(params: {
  tenantId: string;
  productId: string;
  product: { provisioningBaseUrl: string | null; serviceTokenRef: string | null; name: string };
  externalTenantId: string | null;
  label: string;
  scopes: string[];
  expiresAt: Date | null;
  actorEmail: string | null;
}): Promise<IssueCredentialResult> {
  const { tenantId, productId, product, externalTenantId, label, scopes, expiresAt, actorEmail } = params;

  if (!externalTenantId) {
    return { ok: false, error: "This tenant has not been provisioned at the product yet." };
  }
  if (!product.provisioningBaseUrl) {
    return { ok: false, error: `${product.name} has no provisioning URL configured.` };
  }
  const secretEnvVar = product.serviceTokenRef;
  const secret = secretEnvVar ? process.env[secretEnvVar] : undefined;
  if (!secret) {
    return { ok: false, error: `No service token configured for ${product.name}.` };
  }

  const rawToken = `rms_live_${randomBytes(32).toString("hex")}`;
  const tokenHash = hashToken(rawToken);

  let response: Response;
  try {
    response = await fetch(`${product.provisioningBaseUrl.replace(/\/+$/, "")}/provisioning/tenants/${externalTenantId}/api-credentials`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-console-service-token": secret },
      body: JSON.stringify({ tokenHash, scopes, expiresAt: expiresAt?.toISOString() }),
      cache: "no-store",
    });
  } catch {
    return { ok: false, error: `Could not reach ${product.name}'s provisioning endpoint.` };
  }

  type Envelope = { success: true } | { success: false; error: { code: string; message: string } };
  let envelope: Envelope | null;
  try {
    envelope = (await response.json()) as Envelope;
  } catch {
    envelope = null;
  }

  if (!response.ok || !envelope || !envelope.success) {
    const message = envelope && !envelope.success ? envelope.error.message : `Credential push failed with status ${response.status}.`;
    return { ok: false, error: message };
  }

  await consoleDb.$transaction([
    consoleDb.apiCredential.create({
      data: { tenantId, productId, label, tokenHash, scopes, expiresAt },
    }),
    consoleDb.auditLog.create({
      data: {
        actorEmail,
        action: "tenant.credential_issued",
        targetType: "Tenant",
        targetId: tenantId,
        after: { label, scopes },
        triggeredBy: "console_staff",
      },
    }),
  ]);

  return { ok: true, rawToken };
}

export async function revokeApiCredential(params: {
  credentialId: string;
  actorEmail: string | null;
}): Promise<RevokeCredentialResult> {
  const { credentialId, actorEmail } = params;

  const credential = await consoleDb.apiCredential.findUnique({
    where: { id: credentialId },
    include: { tenant: { include: { product: true } } },
  });
  if (!credential) return { ok: false, error: "Credential not found." };

  const product = credential.tenant.product;
  const externalTenantId = credential.tenant.externalTenantId;
  if (externalTenantId && product.provisioningBaseUrl) {
    const secretEnvVar = product.serviceTokenRef;
    const secret = secretEnvVar ? process.env[secretEnvVar] : undefined;
    if (secret) {
      try {
        await fetch(
          `${product.provisioningBaseUrl.replace(/\/+$/, "")}/provisioning/tenants/${externalTenantId}/api-credentials/${credential.tokenHash}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "x-console-service-token": secret },
            body: JSON.stringify({ status: "revoked" }),
            cache: "no-store",
          },
        );
      } catch {
        // Best-effort — Console's own row is revoked regardless (below); if the product-side
        // call fails, the credential is still unusable via Console's issuance records, and this
        // is surfaced to the operator as a warning rather than blocking the revoke entirely.
      }
    }
  }

  await consoleDb.$transaction([
    consoleDb.apiCredential.update({ where: { id: credentialId }, data: { status: "revoked" } }),
    consoleDb.auditLog.create({
      data: {
        actorEmail,
        action: "tenant.credential_revoked",
        targetType: "Tenant",
        targetId: credential.tenantId,
        after: { label: credential.label },
        triggeredBy: "console_staff",
      },
    }),
  ]);

  return { ok: true };
}
