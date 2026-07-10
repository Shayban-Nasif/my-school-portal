"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/firebase/auth";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/hooks/useAuth";
import {
  LayoutDashboard,
  FolderOpen,
  ClipboardList,
  FileQuestion,
  TrendingUp,
  Calendar,
  CalendarClock,
  LogOut,
  BookOpen,
} from "lucide-react";

const navItems = [
  { href: "/student", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/student/materials", icon: FolderOpen, label: "Materials" },
  { href: "/student/assignments", icon: ClipboardList, label: "Assignments" },
  { href: "/student/exams", icon: FileQuestion, label: "Exams" },
  { href: "/student/progress", icon: TrendingUp, label: "My Progress" },
  { href: "/student/routine", icon: CalendarClock, label: "My Routine" },
  { href: "/student/events", icon: Calendar, label: "Calendar" },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function StudentSidebar({ open, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { appUser } = useAuth();

  async function handleSignOut() {
    await signOut();
    router.push("/auth/login");
  }

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-200 ease-in-out",
          "md:static md:z-auto md:translate-x-0 md:flex-shrink-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
          <div className="w-9 h-9 bg-purple-600 rounded-xl flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">EduPortal</p>
            <p className="text-xs text-purple-600 font-medium">Student</p>
          </div>
        </div>

        {/* Student name */}
        {appUser && (
          <div className="px-5 py-3 bg-purple-50 border-b border-purple-100">
            <p className="text-xs text-purple-500 font-medium uppercase tracking-wide">Logged in as</p>
            <p className="text-sm font-semibold text-gray-800 mt-0.5">{appUser.displayName}</p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 overflow-y-auto">
          <ul className="flex flex-col gap-0.5">
            {navItems.map(({ href, icon: Icon, label }) => {
              const active =
                href === "/student" ? pathname === "/student" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-purple-50 text-purple-700"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", active ? "text-purple-600" : "text-gray-400")} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Sign Out */}
        <div className="p-3 border-t border-gray-100">
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors w-full"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
