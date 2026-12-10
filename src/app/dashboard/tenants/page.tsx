import Link from "next/link";
import { consoleDb } from "@/lib/console-db";
import { getSession } from "@/lib/auth";
import { getStaffRole, canWrite } from "@/lib/console-rbac";
import StatusBadge from "./StatusBadge";

export default async function TenantsPage() {
  const session = await getSession();
  const staff = await getStaffRole(session?.email);

  const tenants = await consoleDb.tenant.findMany({
    where: staff?.productId ? { productId: staff.productId } : {},
    orderBy: { createdAt: "desc" },
    include: { product: true, plan: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-console-black">Tenants</h1>
          <p className="mt-1 text-sm text-console-black/50">
            Every business running on a Catalog product.
          </p>
        </div>
        {canWrite(staff) ? (
          <Link
            href="/dashboard/tenants/new"
            className="rounded-[10px] bg-console-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-console-blue-dark"
          >
            Provision new tenant
          </Link>
        ) : null}
      </div>

      {tenants.length === 0 ? (
        <div className="rounded-xl border border-console-border bg-white p-8 text-center text-console-black/50">
          No tenants yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-console-border bg-white">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="bg-console-surface text-left text-xs uppercase tracking-wide text-console-black/50">
                <th className="px-5 py-3 font-medium">Business</th>
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">Plan</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {tenants.map((tenant) => (
                <tr key={tenant.id} className="border-t border-console-border hover:bg-console-surface/60">
                  <td className="px-5 py-3">
                    <Link href={`/dashboard/tenants/${tenant.id}`} className="font-medium text-console-black hover:text-console-blue">
                      {tenant.businessName ?? "—"}
                    </Link>
                    <p className="text-xs text-console-black/40">{tenant.ownerEmail ?? ""}</p>
                  </td>
                  <td className="px-5 py-3 text-console-black/70">{tenant.product.name}</td>
                  <td className="px-5 py-3 text-console-black/70">{tenant.plan?.name ?? "—"}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status={tenant.status} />
                  </td>
                  <td className="px-5 py-3 text-console-black/50">
                    {tenant.createdAt.toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
