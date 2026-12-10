import { redirect } from "next/navigation";
import { consoleDb } from "@/lib/console-db";
import { getSession } from "@/lib/auth";
import { getStaffRole, canWrite } from "@/lib/console-rbac";
import TenantForm from "./TenantForm";

export default async function NewTenantPage() {
  const session = await getSession();
  const staff = await getStaffRole(session?.email);
  if (!canWrite(staff)) redirect("/dashboard/tenants");

  const products = await consoleDb.product.findMany({
    where: staff?.productId ? { id: staff.productId } : {},
    orderBy: { createdAt: "asc" },
    include: { plans: { orderBy: { name: "asc" } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-console-black">Provision new tenant</h1>
        <p className="mt-1 text-sm text-console-black/50">
          Creates the business on the selected product and its own isolated database.
        </p>
      </div>

      <div className="max-w-lg rounded-xl border border-console-border bg-white p-6">
        <TenantForm
          products={products.map((p) => ({
            id: p.id,
            name: p.name,
            plans: p.plans.map((pl) => ({ id: pl.id, name: pl.name })),
          }))}
        />
      </div>
    </div>
  );
}
