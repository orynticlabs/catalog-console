import { consoleDb } from "@/lib/console-db";

export type PushEntitlementsResult = { ok: true } | { ok: false; error: string };

/**
 * Pushes a tenant's current plan's feature set to its product's `PUT /provisioning/tenants/:id/
 * entitlements` endpoint (Phase 4) — called right after a successful `provisionAtProduct`, on
 * every plan change, and from the manual "Change plan" control. Mirrors `provisionAtProduct`'s
 * envelope-unwrapping and auth (src/lib/provisioning.ts) since it talks to the same backend.
 */
export async function pushEntitlements(params: {
  tenant: { id: string; externalTenantId: string | null };
  product: { provisioningBaseUrl: string | null; serviceTokenRef: string | null; name: string };
  plan: { id: string; slug: string; name: string };
  actorEmail: string | null;
  triggeredBy: "console_staff" | "webhook";
}): Promise<PushEntitlementsResult> {
  const { tenant, product, plan, actorEmail, triggeredBy } = params;

  if (!tenant.externalTenantId) {
    return { ok: false, error: "Tenant has no externalTenantId yet — not provisioned at the product." };
  }
  if (!product.provisioningBaseUrl) {
    return { ok: false, error: `${product.name} has no provisioning URL configured.` };
  }
  const secretEnvVar = product.serviceTokenRef;
  const secret = secretEnvVar ? process.env[secretEnvVar] : undefined;
  if (!secret) {
    return { ok: false, error: `No service token configured for ${product.name}.` };
  }

  const planFeatures = await consoleDb.planFeature.findMany({
    where: { planId: plan.id },
    include: { feature: true },
  });
  const featureKeys = planFeatures.map((pf) => pf.feature.key);

  let response: Response;
  try {
    response = await fetch(
      `${product.provisioningBaseUrl.replace(/\/+$/, "")}/provisioning/tenants/${tenant.externalTenantId}/entitlements`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-console-service-token": secret,
        },
        body: JSON.stringify({ planSlug: plan.slug, planName: plan.name, featureKeys }),
        cache: "no-store",
      }
    );
  } catch {
    const message = `Could not reach ${product.name}'s entitlements endpoint.`;
    await logResult(tenant.id, "tenant.entitlements_failed", message, actorEmail, triggeredBy);
    return { ok: false, error: message };
  }

  type Envelope = { success: true; data?: unknown } | { success: false; error: { code: string; message: string } };
  let envelope: Envelope | null;
  try {
    envelope = (await response.json()) as Envelope;
  } catch {
    envelope = null;
  }

  if (!response.ok || !envelope || !envelope.success) {
    const message =
      envelope && !envelope.success ? envelope.error.message : `Entitlement push failed with status ${response.status}.`;
    await logResult(tenant.id, "tenant.entitlements_failed", message, actorEmail, triggeredBy);
    return { ok: false, error: message };
  }

  await logResult(tenant.id, "tenant.entitlements_pushed", `${featureKeys.length} feature(s) for plan "${plan.name}".`, actorEmail, triggeredBy);
  return { ok: true };
}

async function logResult(
  tenantId: string,
  action: string,
  detail: string,
  actorEmail: string | null,
  triggeredBy: "console_staff" | "webhook"
) {
  await consoleDb.auditLog.create({
    data: { actorEmail, action, targetType: "Tenant", targetId: tenantId, after: { detail }, triggeredBy },
  });
}
