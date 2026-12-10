import { NextRequest, NextResponse } from "next/server";
import { consoleDb } from "@/lib/console-db";
import { getCatalogUserById } from "@/lib/catalog-reader";
import { provisionAtProduct } from "@/lib/provisioning";
import { pushEntitlements } from "@/lib/entitlements";

type EventType = "purchase" | "payment_failed" | "cancelled";

interface WebhookBody {
  eventType?: unknown;
  userId?: unknown;
  productSlug?: unknown;
  planName?: unknown;
}

/**
 * Receives a sibling call `catalog` makes alongside its existing orynticlabs-web notifications
 * (subscribe/verify for first payment, checkout/webhook for renewals/failures/cancellations) —
 * see ~/.claude/plans/sparkling-skipping-wombat.md Phase 3. Intentionally minimal payload:
 * Console re-derives the customer and their already-hashed password from the shared Neon DB
 * itself rather than trusting the webhook body, per the architecture's defense-in-depth note.
 */
export async function POST(request: NextRequest) {
  const configured = process.env.CONSOLE_WEBHOOK_SECRET;
  if (!configured) {
    return NextResponse.json({ ok: false, error: "CONSOLE_WEBHOOK_SECRET is not set." }, { status: 503 });
  }
  if (request.headers.get("x-console-webhook-secret") !== configured) {
    return NextResponse.json({ ok: false, error: "Invalid webhook secret." }, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = (await request.json()) as WebhookBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const eventType = typeof body.eventType === "string" ? (body.eventType as EventType) : null;
  const userId = typeof body.userId === "string" ? body.userId : null;
  const productSlug = typeof body.productSlug === "string" ? body.productSlug : null;
  const planName = typeof body.planName === "string" ? body.planName : null;

  if (!eventType || !userId || !productSlug) {
    return NextResponse.json({ ok: false, error: "eventType, userId, and productSlug are required." }, { status: 400 });
  }

  const logDelivery = (status: "processed" | "failed" | "skipped", lastError?: string) =>
    consoleDb.webhookDelivery.create({
      data: { direction: "inbound", eventType, payload: body as object, status, lastError: lastError ?? null, deliveredAt: new Date() },
    });

  const catalogUser = await getCatalogUserById(userId);
  if (!catalogUser) {
    await logDelivery("failed", `No catalog_users row found for userId ${userId}.`);
    return NextResponse.json({ ok: true }); // never make catalog retry on bad/stale data
  }

  const product = await consoleDb.product.findUnique({ where: { slug: productSlug } });
  if (!product) {
    // Expected for any of catalog's other industries not yet onboarded to Console — not an error.
    await logDelivery("skipped", `Product slug "${productSlug}" is not onboarded to Console yet.`);
    return NextResponse.json({ ok: true });
  }

  const existingTenant = await consoleDb.tenant.findUnique({
    where: { productId_catalogUserId: { productId: product.id, catalogUserId: catalogUser.id } },
  });

  if (eventType === "payment_failed") {
    if (!existingTenant) {
      await logDelivery("skipped", "payment_failed received for a tenant that doesn't exist.");
      return NextResponse.json({ ok: true });
    }
    await consoleDb.$transaction([
      consoleDb.tenant.update({ where: { id: existingTenant.id }, data: { status: "past_due" } }),
      consoleDb.auditLog.create({
        data: { action: "tenant.payment_failed", targetType: "Tenant", targetId: existingTenant.id, triggeredBy: "webhook" },
      }),
    ]);
    await logDelivery("processed");
    return NextResponse.json({ ok: true });
  }

  if (eventType === "cancelled") {
    if (!existingTenant) {
      await logDelivery("skipped", "cancelled received for a tenant that doesn't exist.");
      return NextResponse.json({ ok: true });
    }
    await consoleDb.$transaction([
      consoleDb.tenant.update({ where: { id: existingTenant.id }, data: { status: "cancelled" } }),
      consoleDb.auditLog.create({
        data: { action: "tenant.cancelled", targetType: "Tenant", targetId: existingTenant.id, triggeredBy: "webhook" },
      }),
    ]);
    await logDelivery("processed");
    return NextResponse.json({ ok: true });
  }

  // eventType === "purchase" (first-time activation OR a renewal/reactivation of an existing tenant)
  if (!planName) {
    await logDelivery("failed", "purchase event missing planName.");
    return NextResponse.json({ ok: true });
  }
  const plan = await consoleDb.plan.findFirst({
    where: { productId: product.id, name: { equals: planName, mode: "insensitive" } },
  });
  if (!plan) {
    await logDelivery("failed", `No plan named "${planName}" found for product "${productSlug}".`);
    return NextResponse.json({ ok: true });
  }

  if (existingTenant) {
    // Renewal, plan change, or reactivation — the tenant already exists at the product, never
    // re-call its provisioning endpoint.
    const planChanged = existingTenant.planId !== plan.id;
    const reactivated = existingTenant.status === "past_due" || existingTenant.status === "cancelled";
    await consoleDb.$transaction([
      consoleDb.tenant.update({ where: { id: existingTenant.id }, data: { planId: plan.id, status: "active" } }),
      consoleDb.auditLog.create({
        data: {
          action: reactivated ? "tenant.reactivated" : planChanged ? "tenant.plan_changed" : "tenant.renewed",
          targetType: "Tenant",
          targetId: existingTenant.id,
          triggeredBy: "webhook",
        },
      }),
    ]);
    if (planChanged) {
      await pushEntitlements({ tenant: existingTenant, product, plan, actorEmail: null, triggeredBy: "webhook" });
    }
    await logDelivery("processed");
    return NextResponse.json({ ok: true });
  }

  // Brand-new tenant — create the Console row, then provision it at the product.
  const tenant = await consoleDb.tenant.create({
    data: {
      productId: product.id,
      planId: plan.id,
      catalogUserId: catalogUser.id,
      businessName: catalogUser.company ?? catalogUser.name,
      ownerEmail: catalogUser.email,
      status: "provisioning",
    },
  });

  const result = await provisionAtProduct({
    tenantId: tenant.id,
    product,
    businessName: tenant.businessName!,
    ownerName: catalogUser.name,
    email: catalogUser.email,
    passwordHash: catalogUser.passwordHash,
    actorEmail: null,
    triggeredBy: "webhook",
  });

  if (result.ok) {
    const provisioned = await consoleDb.tenant.findUniqueOrThrow({ where: { id: tenant.id } });
    await pushEntitlements({ tenant: provisioned, product, plan, actorEmail: null, triggeredBy: "webhook" });
  }

  await logDelivery(result.ok ? "processed" : "failed", result.ok ? undefined : result.error);
  return NextResponse.json({ ok: true });
}
