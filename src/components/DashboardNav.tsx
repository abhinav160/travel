"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  LayoutDashboard,
  MessageSquare,
  Search,
  User,
  ShieldCheck,
  LogOut,
  Bell,
  Menu,
  X,
  CheckCheck,
} from "lucide-react";
import { logout } from "@/actions/auth";
import { markAllNotificationsAsRead } from "@/actions/notifications";
import DarkModeToggle from "./DarkModeToggle";

interface NotificationItem {
  id: string;
  type: string;
  content: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
}

interface DashboardNavProps {
  currentUser: {
    id: string;
    username: string;
    role: string;
    profile: {
      fullName: string;
      profilePicture: string | null;
    } | null;
  };
  unreadNotifications: NotificationItem[];
  unreadMessagesCount: number;
  children: React.ReactNode;
}

export default function DashboardNav({
  currentUser,
  unreadNotifications,
  unreadMessagesCount,
  children,
}: DashboardNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const unreadNotifCount = unreadNotifications.filter((n) => !n.isRead).length;

  const handleLogout = async () => {
    startTransition(async () => {
      await logout();
      router.push("/login");
      router.refresh();
    });
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsAsRead();
    router.refresh();
  };

  const navLinks = [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-5 h-5" /> },
    { href: "/trips", label: "Browse Trips", icon: <Search className="w-5 h-5" /> },
    {
      href: "/messages",
      label: "Messages",
      icon: <MessageSquare className="w-5 h-5" />,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    { href: `/profile/${currentUser.username}`, label: "My Profile", icon: <User className="w-5 h-5" /> },
  ];

  if (currentUser.role === "ADMIN") {
    navLinks.push({
      href: "/admin",
      label: "Admin Panel",
      icon: <ShieldCheck className="w-5 h-5" />,
    });
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-slate-950 transition-colors">
      
      {/* 1. Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex-shrink-0">
        {/* Brand */}
        <div className="h-16 px-6 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 font-black text-lg text-slate-900 dark:text-white">
          <Compass className="w-5 h-5 text-indigo-500 animate-pulse" />
          <span>TravelBuddy</span>
        </div>

        {/* Links */}
        <nav className="flex-grow p-4 space-y-1">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href !== "/dashboard" && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center justify-between px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                  isActive
                    ? "bg-indigo-650 text-white shadow-md shadow-indigo-600/10"
                    : "text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  {link.icon}
                  <span>{link.label}</span>
                </div>
                {link.badge && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={currentUser.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${currentUser.profile?.fullName}`}
              alt={currentUser.profile?.fullName}
              className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-800"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">
                {currentUser.profile?.fullName || currentUser.username}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                @{currentUser.username}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            disabled={isPending}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-xl text-red-600 hover:bg-red-500/5 active:bg-red-500/10 border border-red-500/10 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* 2. Mobile Nav Drawer Header */}
      <header className="md:hidden h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 font-black text-lg text-slate-900 dark:text-white">
          <Compass className="w-5 h-5 text-indigo-500" />
          <span>TravelBuddy</span>
        </Link>

        <div className="flex items-center gap-2">
          {/* Notifications Trigger */}
          <button
            onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
            className="relative p-2 rounded-lg text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifCount > 0 && (
              <span className="absolute top-1 right-1 bg-red-500 border border-white dark:border-slate-900 w-3 h-3 rounded-full flex items-center justify-center text-[8px] text-white font-bold">
                {unreadNotifCount}
              </span>
            )}
          </button>

          <DarkModeToggle />

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Links Overlay Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed top-16 left-0 w-full h-[calc(100vh-4rem)] bg-white dark:bg-slate-900 z-50 p-4 border-b border-slate-200 dark:border-slate-850 flex flex-col justify-between">
          <nav className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/dashboard" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 text-sm font-semibold rounded-xl ${
                    isActive
                      ? "bg-indigo-650 text-white"
                      : "text-slate-650 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {link.icon}
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={currentUser.profile?.profilePicture || `https://api.dicebear.com/7.x/initials/svg?seed=${currentUser.profile?.fullName}`}
                alt={currentUser.profile?.fullName}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-800"
              />
              <div>
                <p className="text-xs font-bold text-slate-850 dark:text-slate-200">
                  {currentUser.profile?.fullName || currentUser.username}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">@{currentUser.username}</p>
              </div>
            </div>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold rounded-xl text-red-600 border border-red-500/10 hover:bg-red-500/5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      )}

      {/* 3. Main Workspace Area wrapper */}
      <div className="flex-grow flex flex-col min-w-0">
        
        {/* Desktop Header bar */}
        <header className="hidden md:flex h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-8 items-center justify-end gap-4 flex-shrink-0">
          <DarkModeToggle />

          {/* Desktop Notifications Dropdown Trigger */}
          <div className="relative">
            <button
              onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
              className="relative p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350 border border-slate-200/40 dark:border-slate-750 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 bg-red-500 border border-white dark:border-slate-900 w-3 h-3 rounded-full flex items-center justify-center text-[7px] text-white font-bold">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {/* Notification Pane Dropdown */}
            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden py-1 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Notifications
                  </span>
                  {unreadNotifCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="text-[10px] font-bold text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-60 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/40">
                  {unreadNotifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      No notifications yet!
                    </div>
                  ) : (
                    unreadNotifications.map((notif) => {
                      const handleNotifClick = () => {
                        setNotifDropdownOpen(false);
                      };

                      return (
                        <div
                          key={notif.id}
                          className={`p-3 text-xs leading-relaxed transition-colors ${
                            notif.isRead
                              ? "opacity-60 bg-white dark:bg-slate-900"
                              : "bg-indigo-50/20 dark:bg-indigo-950/10 font-medium"
                          }`}
                        >
                          {notif.link ? (
                            <Link href={notif.link} onClick={handleNotifClick} className="block hover:text-indigo-500">
                              {notif.content}
                            </Link>
                          ) : (
                            <span>{notif.content}</span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Workspace content scroll container */}
        <main className="flex-grow p-6 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
