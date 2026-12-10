"use client";

import { useActionState, useState } from "react";
import { login, type LoginResult } from "./actions";

export default function LoginForm({
  next,
  orycmsLoginUrl,
}: {
  next: string;
  orycmsLoginUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState<LoginResult, FormData>(
    login,
    undefined
  );
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="rememberMe" value={rememberMe ? "1" : ""} />

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-sm font-medium text-console-black"
        >
          Oryntic Labs admin email
        </label>
        <div className="relative">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="rgba(11,13,18,.4)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2"
          >
            <path d="M22 6l-10 7L2 6" />
            <rect x="2" y="4" width="20" height="16" rx="2" />
          </svg>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            placeholder="you@company.com"
            className="w-full rounded-[10px] border-[1.5px] border-console-border bg-white py-3 pl-[42px] pr-3.5 text-sm text-console-black outline-none transition focus:border-console-blue focus:ring-4 focus:ring-console-blue/10"
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor="password" className="text-sm font-medium text-console-black">
            Password
          </label>
          {orycmsLoginUrl ? (
            <a
              href={orycmsLoginUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-[#cd4819] transition hover:text-[#a53a14]"
            >
              Reset in Oryntic Labs
            </a>
          ) : null}
        </div>
        <div className="relative">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="rgba(11,13,18,.4)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="••••••••••"
            className="w-full rounded-[10px] border-[1.5px] border-console-border bg-white py-3 pl-[42px] pr-[42px] text-sm text-console-black outline-none transition focus:border-console-blue focus:ring-4 focus:ring-console-blue/10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 flex h-[30px] w-[30px] -translate-y-1/2 items-center justify-center rounded-md text-console-black/45 transition hover:text-console-black/70"
          >
            {showPassword ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div className="-mt-0.5 flex items-center gap-2.5">
        <button
          type="button"
          role="checkbox"
          aria-checked={rememberMe}
          aria-label="Keep me signed in for 7 days"
          onClick={() => setRememberMe((v) => !v)}
          className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-[1.5px] transition"
          style={{
            borderColor: rememberMe ? "var(--console-orange)" : "#d8dbe0",
            background: rememberMe ? "var(--console-orange)" : "#ffffff",
          }}
        >
          {rememberMe && (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </button>
        <span className="text-[13.5px] text-console-black/70">
          Keep me signed in for 7 days
        </span>
      </div>

      {state?.error ? (
        <p className="rounded-lg border border-console-orange/30 bg-console-orange/10 px-3 py-2 text-sm text-console-orange-dark">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-1.5 flex w-full items-center justify-center gap-2.5 rounded-[10px] bg-console-black px-4 py-[13px] text-[15px] font-semibold text-white transition hover:bg-console-blue-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        {pending ? "Signing in…" : "Sign in to console"}
      </button>

      <p className="mt-1.5 text-center text-xs text-console-black/50">
        Verified against your Oryntic Labs admin account.
      </p>

      <p className="text-center text-[13px] text-console-black/60">
        Need an account?&nbsp;
        <a
          href="mailto:admin@orynticlabs.com"
          className="font-semibold text-[#cd4819] transition hover:text-[#a53a14]"
        >
          Contact your Oryntic Labs admin
        </a>
      </p>
    </form>
  );
}
