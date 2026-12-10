const STATS = [
  {
    label: "Total products",
    value: "0",
    accent: "orange" as const,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 8l-9-5-9 5 9 5 9-5z" />
        <path d="M3 8v8l9 5 9-5V8" />
      </svg>
    ),
  },
  {
    label: "Active orders",
    value: "0",
    accent: "blue" as const,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
        <path d="M9 13h6M9 17h6" />
      </svg>
    ),
  },
  {
    label: "Customers",
    value: "0",
    accent: "black" as const,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
      </svg>
    ),
  },
  {
    label: "Revenue (MTD)",
    value: "$0",
    accent: "orange" as const,
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
];

const ACCENT_CLASSES: Record<string, string> = {
  orange: "bg-console-orange/10 text-console-orange",
  blue: "bg-console-blue/10 text-console-blue",
  black: "bg-console-black/[0.06] text-console-black",
};

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-console-border bg-white p-5"
          >
            <div
              className={`mb-3.5 inline-flex h-9 w-9 items-center justify-center rounded-[10px] ${ACCENT_CLASSES[stat.accent]}`}
            >
              {stat.icon}
            </div>
            <p className="text-2xl font-semibold text-console-black">
              {stat.value}
            </p>
            <p className="mt-1 text-sm text-console-black/50">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-console-border bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-console-black">
              Recent products
            </h2>
            <button className="flex items-center gap-1.5 rounded-lg bg-console-black px-3 py-1.5 text-xs font-medium text-white transition hover:bg-console-blue">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              Add product
            </button>
          </div>

          <div className="overflow-hidden rounded-lg border border-console-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-console-surface text-xs uppercase tracking-wide text-console-black/50">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Price</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-console-black/40"
                  >
                    No products yet. Connect your catalog data source to get
                    started.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-console-border bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold text-console-black">
            Quick actions
          </h2>
          <div className="flex flex-col gap-2">
            <button className="flex items-center gap-2.5 rounded-lg border border-console-border px-3 py-2.5 text-left text-sm text-console-black transition hover:border-console-orange hover:text-console-orange-dark">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Import products
            </button>
            <button className="flex items-center gap-2.5 rounded-lg border border-console-border px-3 py-2.5 text-left text-sm text-console-black transition hover:border-console-blue hover:text-console-blue">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <path d="M4 4h16v4H4z" />
                <path d="M4 11h16v9H4z" />
                <line x1="9" y1="15" x2="15" y2="15" />
              </svg>
              Manage categories
            </button>
            <button className="flex items-center gap-2.5 rounded-lg border border-console-border px-3 py-2.5 text-left text-sm text-console-black transition hover:border-console-black">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <path d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
                <path d="M9 13h6M9 17h6" />
              </svg>
              View orders
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
