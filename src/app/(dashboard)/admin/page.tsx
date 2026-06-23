import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";
import {
  getAdminOverview,
  getAdminReports,
  getAllUsersForAdmin,
} from "@/actions/profile";
import AdminPanelContent from "@/components/AdminPanelContent";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const currentUser = await getCurrentUser();

  // Enforce server-side role check
  if (!currentUser || currentUser.role !== "ADMIN") {
    redirect("/dashboard");
  }

  // Load admin datasets in parallel
  const [stats, reports, users] = await Promise.all([
    getAdminOverview(),
    getAdminReports(),
    getAllUsersForAdmin(),
  ]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Platform Administration
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review metrics, verify user profiles, ban malicious users, and audit safety reports.
        </p>
      </div>

      <AdminPanelContent
        stats={stats as any}
        users={users as any}
        reports={reports as any}
      />
    </div>
  );
}
