import { consoleDb } from "@/lib/console-db";

export type StaffRoleName = "super_admin" | "product_admin" | "support" | "read_only";

export interface StaffRole {
  role: StaffRoleName;
  productId: string | null;
}

/**
 * Console staff RBAC (architecture §12) — who, among OrynticLabs' own team, can do what inside
 * Console. Identity comes from external OryCMS (already wired, see src/lib/auth.ts); this is the
 * Console-local authorization layer on top of it. No row for this email -> `null` -> every check
 * below fails closed. Re-read fresh on every call (not embedded in the session JWT) so a role
 * change takes effect immediately, matching how plan entitlements are checked fresh in RMS
 * rather than cached.
 */
export async function getStaffRole(email: string | null | undefined): Promise<StaffRole | null> {
  if (!email) return null;
  const row = await consoleDb.consoleStaffRole.findUnique({ where: { email } });
  if (!row) return null;
  return { role: row.role as StaffRoleName, productId: row.productId };
}

/** super_admin or product_admin — everything else (support, read_only, or no role at all) is
 *  read-only or no access. */
export function canWrite(staff: StaffRole | null): boolean {
  return staff?.role === "super_admin" || staff?.role === "product_admin";
}

export function canManageStaff(staff: StaffRole | null): boolean {
  return staff?.role === "super_admin";
}

/** `productId: null` on the staff row means "all products" for that role. */
export function inScope(staff: StaffRole | null, productId: string): boolean {
  if (!staff) return false;
  return staff.productId === null || staff.productId === productId;
}
