"use client";

import { useActionState } from "react";
import { changeTenantPlan, type ChangePlanResult } from "../actions";

export default function ChangePlanForm({
  tenantId,
  currentPlanId,
  plans,
}: {
  tenantId: string;
  currentPlanId: string | null;
  plans: { id: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState<ChangePlanResult, FormData>(
    changeTenantPlan,
    undefined
  );

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="tenantId" value={tenantId} />
      <select
        name="planId"
        defaultValue={currentPlanId ?? ""}
        className="rounded-lg border-[1.5px] border-console-border bg-white px-2.5 py-1.5 text-sm text-console-black outline-none focus:border-console-blue"
      >
        {plans.map((plan) => (
          <option key={plan.id} value={plan.id}>
            {plan.name}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-console-black px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-console-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving…" : "Change plan"}
      </button>
      {state?.error ? <span className="text-xs text-console-orange-dark">{state.error}</span> : null}
    </form>
  );
}
