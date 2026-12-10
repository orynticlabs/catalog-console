"use client";

import { useActionState, useState } from "react";
import { provisionTenant, type ProvisionResult } from "../actions";

type ProductOption = {
  id: string;
  name: string;
  plans: { id: string; name: string }[];
};

export default function TenantForm({ products }: { products: ProductOption[] }) {
  const [state, formAction, pending] = useActionState<ProvisionResult, FormData>(
    provisionTenant,
    undefined
  );
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const plans = products.find((p) => p.id === productId)?.plans ?? [];

  const inputClass =
    "w-full rounded-[10px] border-[1.5px] border-console-border bg-white px-3.5 py-2.5 text-sm text-console-black outline-none transition focus:border-console-blue focus:ring-4 focus:ring-console-blue/10";
  const labelClass = "mb-1.5 block text-sm font-medium text-console-black";

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <label htmlFor="productId" className={labelClass}>
          Product
        </label>
        <select
          id="productId"
          name="productId"
          required
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className={inputClass}
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="planId" className={labelClass}>
          Plan
        </label>
        <select id="planId" name="planId" required className={inputClass}>
          {plans.map((plan) => (
            <option key={plan.id} value={plan.id}>
              {plan.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="businessName" className={labelClass}>
          Business name
        </label>
        <input id="businessName" name="businessName" required placeholder="Blue Olive Café" className={inputClass} />
      </div>

      <div>
        <label htmlFor="ownerName" className={labelClass}>
          Owner name
        </label>
        <input id="ownerName" name="ownerName" required placeholder="Priya Shah" className={inputClass} />
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          Owner email
        </label>
        <input id="email" name="email" type="email" required placeholder="owner@blueolive.in" className={inputClass} />
      </div>

      <div>
        <label htmlFor="password" className={labelClass}>
          Initial password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          placeholder="At least 8 characters"
          className={inputClass}
        />
      </div>

      {state?.error ? (
        <p className="rounded-lg border border-console-orange/30 bg-console-orange/10 px-3 py-2 text-sm text-console-orange-dark">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-1.5 rounded-[10px] bg-console-black px-4 py-[13px] text-[15px] font-semibold text-white transition hover:bg-console-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Provisioning…" : "Provision tenant"}
      </button>
    </form>
  );
}
