"use client";

import { useActionState, useState } from "react";
import { issueCredentialAction, type IssueCredentialFormResult } from "./credentials-actions";

const SCOPES = [
  { key: "frontstore:menu:read", label: "Read menu (categories & products)" },
  { key: "frontstore:orders:create", label: "Create orders" },
];

export default function IssueCredentialForm({ tenantId }: { tenantId: string }) {
  const [state, formAction, pending] = useActionState<IssueCredentialFormResult, FormData>(
    issueCredentialAction,
    undefined
  );
  const [copied, setCopied] = useState(false);

  const rawToken = state && "rawToken" in state ? state.rawToken : null;
  const error = state && "error" in state ? state.error : null;

  if (rawToken) {
    return (
      <div className="rounded-lg border border-console-orange/30 bg-console-orange/10 p-4">
        <p className="text-sm font-semibold text-console-orange-dark">
          Copy this token now — it will not be shown again.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <code className="flex-1 overflow-x-auto rounded-md bg-white px-2.5 py-2 text-xs text-console-black">
            {rawToken}
          </code>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(rawToken);
              setCopied(true);
            }}
            className="rounded-md bg-console-black px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-console-blue-dark"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-lg border border-console-border p-4">
      <input type="hidden" name="tenantId" value={tenantId} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          name="label"
          required
          placeholder="Label (e.g. Production Frontstore)"
          className="rounded-lg border-[1.5px] border-console-border bg-white px-2.5 py-1.5 text-sm text-console-black outline-none focus:border-console-blue"
        />
        <input
          name="expiresAt"
          type="date"
          className="rounded-lg border-[1.5px] border-console-border bg-white px-2.5 py-1.5 text-sm text-console-black outline-none focus:border-console-blue"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        {SCOPES.map((scope) => (
          <label key={scope.key} className="flex items-center gap-2 text-sm text-console-black">
            <input type="checkbox" name={`scope:${scope.key}`} value="1" className="h-4 w-4" />
            {scope.label}
          </label>
        ))}
      </div>
      {error ? <p className="text-xs text-console-orange-dark">{error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-console-black px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-console-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Issuing…" : "Issue credential"}
      </button>
    </form>
  );
}
