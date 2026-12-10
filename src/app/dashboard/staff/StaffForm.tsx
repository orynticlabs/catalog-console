"use client";

import { useActionState } from "react";
import { addStaffRole, type StaffFormResult } from "./actions";

const ROLES = [
  { value: "super_admin", label: "Super admin" },
  { value: "product_admin", label: "Product admin" },
  { value: "support", label: "Support" },
  { value: "read_only", label: "Read only" },
];

export default function StaffForm({ products }: { products: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState<StaffFormResult, FormData>(addStaffRole, undefined);

  const inputClass =
    "rounded-lg border-[1.5px] border-console-border bg-white px-2.5 py-1.5 text-sm text-console-black outline-none focus:border-console-blue";

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-console-border p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input name="email" type="email" required placeholder="teammate@orynticlabs.com" className={inputClass} />
        <select name="role" required defaultValue="support" className={inputClass}>
          {ROLES.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <select name="productId" defaultValue="" className={inputClass}>
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      {state?.error ? <p className="text-xs text-console-orange-dark">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-console-black px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-console-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Saving…" : "Add / update staff"}
      </button>
    </form>
  );
}
