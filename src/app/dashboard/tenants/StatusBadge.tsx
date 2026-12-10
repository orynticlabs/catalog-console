const STYLES: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  provisioning: "bg-console-blue/10 text-console-blue",
  pending_provisioning: "bg-console-blue/10 text-console-blue",
  provisioning_failed: "bg-console-orange/10 text-console-orange-dark",
  past_due: "bg-amber-100 text-amber-700",
  cancelled: "bg-console-black/10 text-console-black/60",
};

const LABELS: Record<string, string> = {
  active: "Active",
  provisioning: "Provisioning…",
  pending_provisioning: "Pending",
  provisioning_failed: "Failed",
  past_due: "Past due",
  cancelled: "Cancelled",
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        STYLES[status] ?? "bg-console-black/10 text-console-black/60"
      }`}
    >
      {LABELS[status] ?? status}
    </span>
  );
}
