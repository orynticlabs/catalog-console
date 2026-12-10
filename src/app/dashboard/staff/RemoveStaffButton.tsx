"use client";

import { useActionState } from "react";
import { removeStaffRole, type StaffFormResult } from "./actions";

export default function RemoveStaffButton({ email }: { email: string }) {
  const [state, formAction, pending] = useActionState<StaffFormResult, FormData>(removeStaffRole, undefined);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="email" value={email} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-console-border px-2 py-1 text-xs font-medium text-console-black/70 transition hover:border-console-orange hover:text-console-orange-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      {state?.error ? <span className="text-xs text-console-orange-dark">{state.error}</span> : null}
    </form>
  );
}
