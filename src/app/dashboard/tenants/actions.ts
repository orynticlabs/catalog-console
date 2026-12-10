"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { consoleDb } from "@/lib/console-db";
import { provisionAtProduct } from "@/lib/provisioning";
import { pushEntitlements } from "@/lib/entitlements";
import { getStaffRole, canWrite, inScope } from "@/lib/console-rbac";

export type ProvisionResult = { error: string } | void;
export type ChangePlanResult = { error: string } | void;

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export async function provisionTenant(
  _prev: ProvisionResult,
  formData: FormData
): Promise<ProvisionResult> {
  const session = await getSession();

  const productId = String(formData.get("productId") ?? "");
  const planId = String(formData.get("planId") ?? "");
  const businessName = String(formData.get("businessName") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!productId) return { error: "Choose a product." };
  if (!businessName) return { error: "Business name is required." };
  if (!ownerName) return { error: "Owner name is required." };
  if (!email || !EMAIL_RE.test(email)) return { error: "A valid email is required." };
  if (!password || password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }

  const product = await consoleDb.product.findUnique({ where: { id: productId } });
  if (!product) return { error: "That product no longer exists." };

  const staff = await getStaffRole(session?.email);
  if (!canWrite(staff) || !inScope(staff, product.id)) {
    return { error: "You don't have permission to provision tenants for this product." };
  }

  let plan = null;
  if (planId) {
    plan = await consoleDb.plan.findUnique({ where: { id: planId } });
    if (!plan || plan.productId !== productId) {
      return { error: "That plan doesn't belong to the selected product." };
    }
  }

  const tenant = await consoleDb.tenant.create({
    data: {
      productId,
      planId: plan?.id ?? null,
      businessName,
      ownerEmail: email,
      status: "provisioning",
    },
  });

  const passwordHash = await bcrypt.hash(password, 10);

  const result = await provisionAtProduct({
    tenantId: tenant.id,
    product,
    businessName,
    ownerName,
    email,
    passwordHash,
    actorEmail: session?.email ?? null,
    triggeredBy: "console_staff",
  });

  if (!result.ok) return { error: result.error };

  if (plan) {
    // provisionAtProduct just updated this Tenant row with a real externalTenantId — re-fetch
    // rather than trust the stale pre-provisioning value.
    const provisioned = await consoleDb.tenant.findUniqueOrThrow({ where: { id: tenant.id } });
    await pushEntitlements({
      tenant: provisioned,
      product,
      plan,
      actorEmail: session?.email ?? null,
      triggeredBy: "console_staff",
    });
  }

  redirect(`/dashboard/tenants/${tenant.id}`);
}

export async function changeTenantPlan(
  _prev: ChangePlanResult,
  formData: FormData
): Promise<ChangePlanResult> {
  const session = await getSession();
  const tenantId = String(formData.get("tenantId") ?? "");
  const planId = String(formData.get("planId") ?? "");

  const tenant = await consoleDb.tenant.findUnique({ where: { id: tenantId }, include: { product: true } });
  if (!tenant) return { error: "Tenant not found." };

  const staff = await getStaffRole(session?.email);
  if (!canWrite(staff) || !inScope(staff, tenant.productId)) {
    return { error: "You don't have permission to change this tenant's plan." };
  }

  const plan = await consoleDb.plan.findUnique({ where: { id: planId } });
  if (!plan || plan.productId !== tenant.productId) {
    return { error: "That plan doesn't belong to this tenant's product." };
  }

  const previousPlanId = tenant.planId;
  await consoleDb.tenant.update({ where: { id: tenant.id }, data: { planId: plan.id } });
  await consoleDb.auditLog.create({
    data: {
      actorEmail: session?.email ?? null,
      action: "tenant.plan_changed",
      targetType: "Tenant",
      targetId: tenant.id,
      before: { planId: previousPlanId },
      after: { planId: plan.id },
      triggeredBy: "console_staff",
    },
  });

  const result = await pushEntitlements({
    tenant: { id: tenant.id, externalTenantId: tenant.externalTenantId },
    product: tenant.product,
    plan,
    actorEmail: session?.email ?? null,
    triggeredBy: "console_staff",
  });

  if (!result.ok) return { error: `Plan updated, but pushing entitlements failed: ${result.error}` };

  revalidatePath(`/dashboard/tenants/${tenant.id}`);
}
