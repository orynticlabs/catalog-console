"use client";

import Link from "next/link";
import { useState } from "react";

function initialsFrom(value: string) {
  const base = value.includes("@") ? value.split("@")[0] : value;
  const parts = base.split(/[\s._-]+/).filter(Boolean);
  const letters =
    parts.length >= 2 ? parts[0][0] + parts[1][0] : base.slice(0, 2);
  return letters.toUpperCase();
}

export default function Topbar({
  email,
  name,
  avatarUrl,
}: {
  email: string;
  name?: string | null;
  avatarUrl?: string | null;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const initials = initialsFrom(name?.trim() || email);

  return (
    <header className="relative flex h-16 items-center justify-between border-b border-console-border bg-white px-7">
      <div>
        <p className="text-sm font-semibold text-console-black">Overview</p>
        <p className="text-xs text-console-black/50">
          Everything about your catalog, at a glance
        </p>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label="Notifications"
          className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border border-console-border text-console-black/55 transition hover:border-console-blue hover:text-console-blue"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Open profile menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className={`flex h-[34px] w-[34px] items-center justify-center rounded-[9px] border transition ${
            menuOpen
              ? "border-console-blue text-console-blue"
              : "border-console-border text-console-black/55 hover:border-console-blue hover:text-console-blue"
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
            <circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none" />
          </svg>
        </button>

        {menuOpen && (
          <>
            {/* Click-outside backdrop */}
            <button
              type="button"
              aria-label="Close menu"
              tabIndex={-1}
              onClick={() => setMenuOpen(false)}
              className="fixed inset-0 z-10 cursor-default"
            />
            <div className="absolute right-7 top-[58px] z-20 w-64 overflow-hidden rounded-xl border border-console-border bg-white shadow-[0_12px_32px_-12px_rgba(11,13,18,.25)]">
              <div className="flex items-center gap-2.5 border-b border-console-border px-4 py-3.5">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- arbitrary external avatar source, not an optimizable local asset
                  <img
                    src={avatarUrl}
                    alt=""
                    className="h-9 w-9 shrink-0 rounded-full border border-console-border object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-console-blue to-[#3b6df0] text-xs font-bold text-white">
                    {initials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-console-black">
                    {name?.trim() || "Admin User"}
                  </p>
                  <p className="truncate text-[11.5px] text-console-black/50">
                    {email}
                  </p>
                </div>
              </div>

              <nav className="p-1.5">
                <Link
                  href="/dashboard/settings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-console-black transition hover:bg-console-surface"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-console-black/55">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                  </svg>
                  Account settings
                </Link>
              </nav>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
