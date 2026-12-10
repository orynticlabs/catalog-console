import { redirect } from "next/navigation";
import { consoleDb } from "@/lib/console-db";
import { getSession } from "@/lib/auth";
import { getStaffRole, canManageStaff } from "@/lib/console-rbac";
import StaffForm from "./StaffForm";
import RemoveStaffButton from "./RemoveStaffButton";

export default async function StaffPage() {
  const session = await getSession();
  const staff = await getStaffRole(session?.email);
  if (!canManageStaff(staff)) redirect("/dashboard");

  const [roles, products] = await Promise.all([
    consoleDb.consoleStaffRole.findMany({ orderBy: { createdAt: "asc" } }),
    consoleDb.product.findMany({ orderBy: { createdAt: "asc" } }),
  ]);
  const productsById = new Map(products.map((p) => [p.id, p.name]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-lg font-semibold text-console-black">Staff &amp; roles</h1>
        <p className="mt-1 text-sm text-console-black/50">
          Who on the OrynticLabs team can do what inside Console.
        </p>
      </div>

      <section className="rounded-xl border border-console-border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-console-black">Current staff</h2>
        <ul className="mb-4 flex flex-col gap-2">
          {roles.map((r) => (
            <li
              key={r.email}
              className="flex items-center justify-between rounded-lg border border-console-border px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium text-console-black">{r.email}</p>
                <p className="text-xs text-console-black/45">
                  {r.role} · {r.productId ? productsById.get(r.productId) ?? "Unknown product" : "All products"}
                </p>
              </div>
              <RemoveStaffButton email={r.email} />
            </li>
          ))}
        </ul>
        <StaffForm products={products.map((p) => ({ id: p.id, name: p.name }))} />
      </section>
    </div>
  );
}
