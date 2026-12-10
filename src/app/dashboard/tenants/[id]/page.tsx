import { notFound } from "next/navigation";
import { consoleDb } from "@/lib/console-db";
import { getSession } from "@/lib/auth";
import { getStaffRole, canWrite, inScope } from "@/lib/console-rbac";
import StatusBadge from "../StatusBadge";
import ChangePlanForm from "./ChangePlanForm";
import IssueCredentialForm from "./IssueCredentialForm";
import RevokeCredentialButton from "./RevokeCredentialButton";

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-console-black/40">{label}</p>
      <p className="mt-0.5 text-sm text-console-black">{value?.trim() ? value : "—"}</p>
    </div>
  );
}

export default async function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tenant = await consoleDb.tenant.findUnique({
    where: { id },
    include: { product: true, plan: true, deployment: true },
  });
  if (!tenant) notFound();

  const session = await getSession();
  const staff = await getStaffRole(session?.email);
  if (!inScope(staff, tenant.productId)) {
    return (
      <div className="rounded-xl border border-console-border bg-white p-8 text-center text-console-black/50">
        You don&apos;t have access to this tenant.
      </div>
    );
  }
  const writable = canWrite(staff);

  const [auditLog, plans, planFeatures, credentials] = await Promise.all([
    consoleDb.auditLog.findMany({
      where: { targetType: "Tenant", targetId: tenant.id },
      orderBy: { createdAt: "desc" },
    }),
    consoleDb.plan.findMany({ where: { productId: tenant.productId }, orderBy: { name: "asc" } }),
    tenant.planId
      ? consoleDb.planFeature.findMany({ where: { planId: tenant.planId }, include: { feature: true } })
      : Promise.resolve([]),
    consoleDb.apiCredential.findMany({ where: { tenantId: tenant.id }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-console-black">
            {tenant.businessName ?? "Untitled tenant"}
          </h1>
          <p className="mt-1 text-sm text-console-black/50">{tenant.product.name}</p>
        </div>
        <StatusBadge status={tenant.status} />
      </div>

      {tenant.status === "provisioning_failed" && tenant.lastProvisioningError ? (
        <div className="rounded-xl border border-console-orange/30 bg-console-orange/10 p-4 text-sm text-console-orange-dark">
          <p className="font-semibold">Provisioning failed</p>
          <p className="mt-1">{tenant.lastProvisioningError}</p>
        </div>
      ) : null}

      <section className="rounded-xl border border-console-border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-console-black">Overview</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Business name" value={tenant.businessName} />
          <Field label="Owner email" value={tenant.ownerEmail} />
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-console-black/40">Plan</p>
            <div className="mt-1">
              {writable ? (
                <ChangePlanForm tenantId={tenant.id} currentPlanId={tenant.planId} plans={plans} />
              ) : (
                <p className="text-sm text-console-black">{tenant.plan?.name ?? "—"}</p>
              )}
            </div>
          </div>
          <Field label="Created" value={tenant.createdAt.toLocaleString()} />
          <Field label="Provisioned" value={tenant.provisionedAt?.toLocaleString()} />
          <Field label="Public URL" value={tenant.publicUrl} />
        </div>
      </section>

      <section className="rounded-xl border border-console-border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-console-black">Features</h2>
        {planFeatures.length === 0 ? (
          <p className="text-sm text-console-black/40">No features entitled for this plan.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
            {planFeatures.map((pf) => (
              <li key={pf.featureId} className="flex items-center gap-2 text-sm text-console-black">
                <span className="text-console-blue">✓</span>
                {pf.feature.label}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-console-border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-console-black">Schema &amp; server</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="External tenant ID" value={tenant.externalTenantId} />
          <Field label="Business database" value={tenant.businessDatabaseName} />
          <Field label="Deployment" value={tenant.deployment?.label} />
          <Field label="Base API URL" value={tenant.deployment?.baseApiUrl} />
        </div>
      </section>

      <section className="rounded-xl border border-console-border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-console-black">API credentials</h2>
        <p className="mb-4 text-xs text-console-black/50">
          For wiring up this tenant&apos;s custom Frontstore. The raw token is shown only once, right after issuing it.
        </p>
        {credentials.length > 0 && (
          <ul className="mb-4 flex flex-col gap-2">
            {credentials.map((cred) => (
              <li
                key={cred.id}
                className="flex items-center justify-between rounded-lg border border-console-border px-3 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-console-black">{cred.label}</p>
                  <p className="text-xs text-console-black/45">
                    {cred.scopes.join(", ")} · {cred.status} · {cred.createdAt.toLocaleDateString()}
                  </p>
                </div>
                {cred.status === "active" && writable ? (
                  <RevokeCredentialButton tenantId={tenant.id} credentialId={cred.id} />
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {writable ? <IssueCredentialForm tenantId={tenant.id} /> : null}
      </section>

      <section className="rounded-xl border border-console-border bg-white p-6">
        <h2 className="mb-4 text-sm font-semibold text-console-black">Audit log</h2>
        {auditLog.length === 0 ? (
          <p className="text-sm text-console-black/40">No activity yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {auditLog.map((entry) => (
              <li key={entry.id} className="border-t border-console-border pt-3 first:border-t-0 first:pt-0">
                <p className="text-sm text-console-black">
                  <span className="font-medium">{entry.action}</span>
                  <span className="text-console-black/40"> · {entry.triggeredBy}</span>
                  {entry.actorEmail ? <span className="text-console-black/40"> · {entry.actorEmail}</span> : null}
                </p>
                <p className="mt-0.5 text-xs text-console-black/40">{entry.createdAt.toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
