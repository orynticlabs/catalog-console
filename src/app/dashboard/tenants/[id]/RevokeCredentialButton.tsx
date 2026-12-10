"use client";

import { useActionState } from "react";
import { revokeCredentialAction, type RevokeCredentialFormResult } from "./credentials-actions";

export default function RevokeCredentialButton({ tenantId, credentialId }: { tenantId: string; credentialId: string }) {
  const [state, formAction, pending] = useActionState<RevokeCredentialFormResult, FormData>(
    revokeCredentialAction,
    undefined
  );

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="tenantId" value={tenantId} />
      <input type="hidden" name="credentialId" value={credentialId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border border-console-border px-2 py-1 text-xs font-medium text-console-black/70 transition hover:border-console-orange hover:text-console-orange-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Revoking…" : "Revoke"}
      </button>
      {state?.error ? <span className="text-xs text-console-orange-dark">{state.error}</span> : null}
    </form>
  );
}
