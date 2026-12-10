import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getStaffRole, canManageStaff } from "@/lib/console-rbac";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const staff = await getStaffRole(session.email);

  return (
    <div className="flex min-h-screen bg-console-surface">
      <Sidebar
        email={session.email}
        name={session.name}
        avatarUrl={session.avatarUrl}
        canManageStaff={canManageStaff(staff)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          email={session.email}
          name={session.name}
          avatarUrl={session.avatarUrl}
        />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
