import { consoleDb } from "@/lib/console-db";

export default async function ProductsPage() {
  const products = await consoleDb.product.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      plans: {
        orderBy: { name: "asc" },
        include: { planFeatures: { include: { feature: true } } },
      },
      features: { orderBy: { key: "asc" } },
    },
  });

  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-console-border bg-white p-8 text-center text-console-black/50">
        No products yet. Seed one with{" "}
        <code className="rounded bg-console-surface px-1.5 py-0.5 text-console-black">
          node --env-file=.env.local scripts/seed-console.mjs
        </code>
        .
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {products.map((product) => (
        <div
          key={product.id}
          className="rounded-xl border border-console-border bg-white p-6"
        >
          <div className="mb-1 flex items-center gap-2.5">
            <h2 className="text-base font-semibold text-console-black">
              {product.name}
            </h2>
            <span className="rounded-full bg-console-surface px-2 py-0.5 text-xs font-medium text-console-black/55">
              {product.slug}
            </span>
          </div>
          {product.provisioningBaseUrl && (
            <p className="mb-5 text-xs text-console-black/45">
              Provisioning: {product.provisioningBaseUrl}
            </p>
          )}

          <div className="overflow-x-auto rounded-lg border border-console-border">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="bg-console-surface text-left text-xs uppercase tracking-wide text-console-black/50">
                  <th className="px-4 py-2.5 font-medium">Feature</th>
                  {product.plans.map((plan) => (
                    <th
                      key={plan.id}
                      className="px-4 py-2.5 text-center font-medium"
                    >
                      {plan.name}
                      {plan.displayPriceRef && (
                        <span className="block text-[11px] font-normal normal-case text-console-black/40">
                          {plan.displayPriceRef}
                        </span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.features.map((feature) => (
                  <tr
                    key={feature.id}
                    className="border-t border-console-border"
                  >
                    <td className="px-4 py-2.5 text-console-black">
                      {feature.label}
                    </td>
                    {product.plans.map((plan) => {
                      const included = plan.planFeatures.some(
                        (pf) => pf.featureId === feature.id
                      );
                      return (
                        <td
                          key={plan.id}
                          className="px-4 py-2.5 text-center"
                        >
                          {included ? (
                            <span className="text-console-blue">✓</span>
                          ) : (
                            <span className="text-console-black/20">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
