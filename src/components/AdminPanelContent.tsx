"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Compass,
  ShieldAlert,
  CheckCircle,
  AlertTriangle,
  UserX,
  UserCheck,
  Check,
  Flag,
} from "lucide-react";
import { toggleVerifyUser, toggleBanUser, resolveReport } from "@/actions/profile";
import { formatDate } from "@/lib/utils";

interface AdminPanelContentProps {
  stats: {
    totalUsers: number;
    totalTrips: number;
    activeTrips: number;
    reportsCount: number;
  };
  users: any[];
  reports: any[];
}

export default function AdminPanelContent({ stats, users, reports }: AdminPanelContentProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeSubTab, setActiveSubTab] = useState<"users" | "reports">("users");

  const handleToggleVerify = async (userId: string) => {
    startTransition(async () => {
      const res = await toggleVerifyUser(userId);
      alert(res.message);
      router.refresh();
    });
  };

  const handleToggleBan = async (userId: string) => {
    if (!confirm("Are you sure you want to change the ban status for this user? Banned users cannot log in.")) return;
    startTransition(async () => {
      const res = await toggleBanUser(userId);
      alert(res.message);
      router.refresh();
    });
  };

  const handleResolveReport = async (reportId: string) => {
    startTransition(async () => {
      const res = await resolveReport(reportId);
      alert(res.message);
      router.refresh();
    });
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* 1. Admin Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Users */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-500 border border-indigo-500/15">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Users</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{stats.totalUsers}</p>
          </div>
        </div>

        {/* Total Trips */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-500 border border-indigo-500/15">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Trips</p>
            <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{stats.totalTrips}</p>
          </div>
        </div>

        {/* Active Open Groups */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500 border border-emerald-500/15">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Trips</p>
            <p className="text-xl font-extrabold text-emerald-500 mt-0.5">{stats.activeTrips}</p>
          </div>
        </div>

        {/* Pending Audits reports */}
        <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md flex items-center gap-4">
          <div className="p-3 bg-red-500/10 rounded-xl text-red-500 border border-red-500/15">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Pending Reports</p>
            <p className="text-xl font-extrabold text-red-500 mt-0.5">{stats.reportsCount}</p>
          </div>
        </div>
      </div>

      {/* 2. Sub-tab headers */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-4">
        <button
          onClick={() => setActiveSubTab("users")}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
            activeSubTab === "users"
              ? "border-indigo-500 text-indigo-500"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          Manage Users
        </button>
        <button
          onClick={() => setActiveSubTab("reports")}
          className={`px-4 py-2 text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
            activeSubTab === "reports"
              ? "border-indigo-500 text-indigo-500"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
          }`}
        >
          Reports & Safety Logs
          {stats.reportsCount > 0 && (
            <span className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
              {stats.reportsCount}
            </span>
          )}
        </button>
      </div>

      {/* 3. Sub-tab content */}
      <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        
        {/* Sub-tab A: Users Table */}
        {activeSubTab === "users" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-450 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">User Details</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Verification</th>
                  <th className="px-6 py-4">Joined Date</th>
                  <th className="px-6 py-4 text-right">Moderations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850/60 text-xs">
                {users.map((user) => {
                  const name = user.profile?.fullName || user.username;
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/20 font-medium">
                      <td className="px-6 py-4 flex flex-col">
                        <span className="font-bold text-slate-900 dark:text-white">{name}</span>
                        <span className="text-[10px] text-slate-500">@{user.username}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-650 dark:text-slate-400">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] ${
                          user.role === "ADMIN" 
                            ? "bg-indigo-500/10 text-indigo-500 border-indigo-500/20" 
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-transparent"
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`flex items-center gap-1 font-bold ${user.isVerified ? "text-indigo-500" : "text-slate-400"}`}>
                          {user.isVerified ? "✓ Verified" : "Unverified"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500">{formatDate(user.createdAt)}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleToggleVerify(user.id)}
                          disabled={isPending}
                          className="px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-lg cursor-pointer"
                        >
                          {user.isVerified ? "Revoke Badge" : "Grant Badge"}
                        </button>
                        
                        {user.role !== "ADMIN" && (
                          <button
                            onClick={() => handleToggleBan(user.id)}
                            disabled={isPending}
                            className={`px-2.5 py-1.5 border rounded-lg font-bold cursor-pointer ${
                              user.isBanned
                                ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20"
                                : "bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20"
                            }`}
                          >
                            {user.isBanned ? "Unban User" : "Ban User"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Sub-tab B: Reports & Audit Table */}
        {activeSubTab === "reports" && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-slate-450 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <th className="px-6 py-4">Reported User</th>
                  <th className="px-6 py-4">Reporter</th>
                  <th className="px-6 py-4">Reason</th>
                  <th className="px-6 py-4">Date Submitted</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Moderations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850/60 text-xs">
                {reports.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">
                      No reports found in history log.
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => {
                    const reportedName = report.reportedUser.profile?.fullName || report.reportedUser.username;
                    return (
                      <tr key={report.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-900/20 font-medium">
                        <td className="px-6 py-4 flex flex-col">
                          <span className="font-bold text-slate-900 dark:text-white">{reportedName}</span>
                          <span className="text-[10px] text-slate-500">@{report.reportedUser.username}</span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-450">@{report.reporter.username}</td>
                        <td className="px-6 py-4 text-slate-650 dark:text-slate-400 max-w-xs truncate" title={report.reason}>
                          {report.reason}
                        </td>
                        <td className="px-6 py-4 text-slate-500">{formatDate(report.createdAt)}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${
                            report.status === "PENDING"
                              ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          }`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          {report.status === "PENDING" ? (
                            <>
                              <button
                                onClick={() => handleResolveReport(report.id)}
                                disabled={isPending}
                                className="px-2.5 py-1.5 bg-indigo-650 hover:bg-indigo-600 text-white rounded-lg cursor-pointer"
                              >
                                Resolve
                              </button>
                              
                              {!report.reportedUser.isBanned && (
                                <button
                                  onClick={() => handleToggleBan(report.reportedUser.id)}
                                  disabled={isPending}
                                  className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg cursor-pointer font-bold"
                                >
                                  Ban Offender
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-slate-400 italic">Audited & Resolved</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
}
