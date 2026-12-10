import { consoleDb } from "@/lib/console-db";

export type ProvisionAtProductResult = { ok: true } | { ok: false; error: string };

/**
 * Calls a product's own provisioning endpoint for an existing Console `Tenant` row (already
 * created by the caller, status "provisioning"), and records the outcome — success or failure —
 * on that Tenant plus an AuditLog row. Shared by the manual "Provision new tenant" form
 * (Phase 2) and the automatic catalog-purchase webhook (Phase 3), so the envelope-unwrapping
 * logic (every restaurant-cafe-backend response is wrapped in `{success,data}`/`{success,error}`
 * — see src/common/envelope/envelope.interceptor.ts there) lives in exactly one place.
 */
export async function provisionAtProduct(params: {
  tenantId: string;
  product: { provisioningBaseUrl: string | null; serviceTokenRef: string | null; name: string };
  businessName: string;
  ownerName: string;
  email: string;
  passwordHash: string;
  actorEmail: string | null;
  triggeredBy: "console_staff" | "webhook";
}): Promise<ProvisionAtProductResult> {
  const { tenantId, product, businessName, ownerName, email, passwordHash, actorEmail, triggeredBy } = params;

  if (!product.provisioningBaseUrl) {
    const message = `${product.name} has no provisioning URL configured.`;
    await failProvisioning(tenantId, message, actorEmail, triggeredBy);
    return { ok: false, error: message };
  }

  const secretEnvVar = product.serviceTokenRef;
  const secret = secretEnvVar ? process.env[secretEnvVar] : undefined;
  if (!secret) {
    const message = `No service token configured for ${product.name} (serviceTokenRef: ${secretEnvVar ?? "none"}).`;
    await failProvisioning(tenantId, message, actorEmail, triggeredBy);
    return { ok: false, error: message };
  }

  let response: Response;
  try {
    response = await fetch(`${product.provisioningBaseUrl.replace(/\/+$/, "")}/provisioning/tenants`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-console-service-token": secret,
      },
      body: JSON.stringify({ businessName, ownerName, email, passwordHash }),
      cache: "no-store",
    });
  } catch {
    const message = `Could not reach ${product.name}'s provisioning endpoint (${product.provisioningBaseUrl}).`;
    await failProvisioning(tenantId, message, actorEmail, triggeredBy);
    return { ok: false, error: message };
  }

  // restaurant-cafe-backend wraps every response in EnvelopeInterceptor's
  // {success:true, data} / {success:false, error:{code,message}} shape — never the flat body.
  type Envelope =
    | { success: true; data: { tenantId?: string; outletId?: string; userId?: string; businessDatabaseName?: string } }
    | { success: false; error: { code: string; message: string } };

  let envelope: Envelope | null;
  try {
    envelope = (await response.json()) as Envelope;
  } catch {
    envelope = null;
  }

  if (!response.ok || !envelope || !envelope.success) {
    const message =
      envelope && !envelope.success
        ? envelope.error.message
        : `Provisioning failed with status ${response.status}.`;
    await failProvisioning(tenantId, message, actorEmail, triggeredBy);
    return { ok: false, error: message };
  }

  const result = envelope.data;

  await consoleDb.$transaction([
    consoleDb.tenant.update({
      where: { id: tenantId },
      data: {
        status: "active",
        externalTenantId: result.tenantId ?? null,
        businessDatabaseName: result.businessDatabaseName ?? null,
        provisionedAt: new Date(),
      },
    }),
    consoleDb.auditLog.create({
      data: {
        actorEmail,
        action: "tenant.provision",
        targetType: "Tenant",
        targetId: tenantId,
        after: result as object,
        triggeredBy,
      },
    }),
  ]);

  return { ok: true };
}

async function failProvisioning(
  tenantId: string,
  message: string,
  actorEmail: string | null,
  triggeredBy: "console_staff" | "webhook"
) {
  await consoleDb.$transaction([
    consoleDb.tenant.update({
      where: { id: tenantId },
      data: { status: "provisioning_failed", lastProvisioningError: message },
    }),
    consoleDb.auditLog.create({
      data: {
        actorEmail,
        action: "tenant.provision_failed",
        targetType: "Tenant",
        targetId: tenantId,
        after: { error: message },
        triggeredBy,
      },
    }),
  ]);
}
