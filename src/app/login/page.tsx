import Image from "next/image";
import LoginForm from "./LoginForm";

const FEATURES = [
  "Real-time catalog sync across every storefront channel",
  "Granular ad placement and promotion scheduling controls",
  "Role-based access with a full, exportable audit trail",
  "Enterprise session security, SSO-ready architecture",
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const orycmsAppUrl = process.env.ORYCMS_APP_URL;
  const orycmsLoginUrl = orycmsAppUrl
    ? `${orycmsAppUrl.replace(/\/+$/, "")}/login`
    : null;

  return (
    <div className="h-screen w-full overflow-hidden flex">
      {/* LEFT BRAND PANEL — 60% */}
      <div
        className="relative hidden h-full flex-col justify-between overflow-hidden px-16 py-14 text-white lg:flex lg:basis-[60%]"
        style={{
          background:
            "linear-gradient(165deg, #0b0d12 0%, #12151d 55%, #121a2e 100%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.05) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full blur-sm"
          style={{
            background:
              "radial-gradient(circle, rgba(245,130,11,.45) 0%, rgba(245,130,11,0) 70%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -left-28 h-96 w-96 rounded-full blur-md"
          style={{
            background:
              "radial-gradient(circle, rgba(29,78,216,.4) 0%, rgba(29,78,216,0) 70%)",
          }}
        />

        <div className="relative z-10">
          <Image
            src="/oryntic-labs-logo-white.png"
            alt="Oryntic Labs"
            width={4154}
            height={626}
            className="h-6 w-auto"
            priority
          />

          <span className="mt-[34px] block text-[11px] font-semibold uppercase tracking-[2px] text-white/45">
            Admin Control System
          </span>

          <div className="mt-3.5 h-[3px] w-10 rounded-full bg-console-orange" />

          <h1 className="mt-[18px] max-w-[560px] text-[44px] font-semibold leading-[1.18]">
            Command every product, price, and placement — from one secure
            console.
          </h1>

          <p className="mt-[18px] max-w-[520px] text-base leading-relaxed text-white/70">
            Catalog Console is the control plane for your product catalog and
            ad placements across every storefront — built for teams operating
            at scale.
          </p>

          <ul className="mt-[34px] flex flex-col gap-[15px]">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span className="mt-px flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-console-orange/40 bg-console-orange/[0.16]">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--console-orange)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
                <span className="text-sm leading-relaxed text-white/85">
                  {feature}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-[22px]">
          <div className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="rgba(255,255,255,.55)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <span className="text-xs text-white/60">
              Encrypted sessions · Audit-logged access
            </span>
          </div>
          <span className="rounded-full border border-console-blue/45 bg-console-blue/20 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-[#a9c2ff]">
            PRODUCTION
          </span>
        </div>
      </div>

      {/* RIGHT FORM PANEL — 40% */}
      <div className="relative flex h-full flex-1 items-center justify-center overflow-y-auto bg-console-surface px-6 py-10 lg:basis-[40%]">
        <div className="w-full max-w-[392px]">
          <div className="mb-7 flex items-center rounded-[10px] bg-console-black px-4 py-2.5 lg:hidden">
            <Image
              src="/oryntic-labs-logo-white.png"
              alt="Oryntic Labs"
              width={4154}
              height={626}
              className="h-5 w-auto"
              priority
            />
          </div>

          <div className="relative overflow-hidden rounded-[22px] border border-console-border bg-white px-[34px] pb-9 pt-9 shadow-[0_1px_2px_rgba(11,13,18,.04),0_28px_56px_-22px_rgba(11,13,18,.24)]">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1"
              style={{
                background:
                  "linear-gradient(90deg, var(--console-orange) 0%, #1d4ed8 100%)",
              }}
            />

            <span className="block text-[11px] font-bold uppercase tracking-[1.5px] text-console-blue">
              Welcome back
            </span>
            <h1 className="mb-[7px] mt-[9px] text-2xl font-semibold leading-tight text-console-black">
              Sign in to Catalog Console
            </h1>
            <p className="mb-[30px] text-[13.5px] leading-relaxed text-console-black/60">
              Enter your admin credentials to access the control panel.
            </p>

            <LoginForm
              next={next ?? "/dashboard"}
              orycmsLoginUrl={orycmsLoginUrl}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
