"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { consoleDb } from "@/lib/console-db";
import { getStaffRole, canManageStaff, type StaffRoleName } from "@/lib/console-rbac";

export type StaffFormResult = { error: string } | void;

const VALID_ROLES: StaffRoleName[] = ["super_admin", "product_admin", "support", "read_only"];
const EMAIL_RE = /^\S+@\S+\.\S+$/;

export async function addStaffRole(_prev: StaffFormResult, formData: FormData): Promise<StaffFormResult> {
  const session = await getSession();
  const staff = await getStaffRole(session?.email);
  if (!canManageStaff(staff)) return { error: "Only super admins can manage staff roles." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "");
  const productId = String(formData.get("productId") ?? "") || null;

  if (!email || !EMAIL_RE.test(email)) return { error: "A valid email is required." };
  if (!VALID_ROLES.includes(role as StaffRoleName)) return { error: "Choose a valid role." };

  await consoleDb.consoleStaffRole.upsert({
    where: { email },
    update: { role, productId },
    create: { email, role, productId },
  });
  await consoleDb.auditLog.create({
    data: {
      actorEmail: session?.email ?? null,
      action: "staff.role_set",
      targetType: "ConsoleStaffRole",
      targetId: email,
      after: { role, productId },
      triggeredBy: "console_staff",
    },
  });

  revalidatePath("/dashboard/staff");
}

export async function removeStaffRole(_prev: StaffFormResult, formData: FormData): Promise<StaffFormResult> {
  const session = await getSession();
  const staff = await getStaffRole(session?.email);
  if (!canManageStaff(staff)) return { error: "Only super admins can manage staff roles." };

  const email = String(formData.get("email") ?? "");
  if (!email) return { error: "Missing email." };
  if (email === session?.email) return { error: "You can't remove your own access." };

  await consoleDb.consoleStaffRole.delete({ where: { email } });
  await consoleDb.auditLog.create({
    data: {
      actorEmail: session?.email ?? null,
      action: "staff.role_removed",
      targetType: "ConsoleStaffRole",
      targetId: email,
      triggeredBy: "console_staff",
    },
  });

  revalidatePath("/dashboard/staff");
}
