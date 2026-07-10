"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { signOut } from "@/lib/firebase/auth";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderOpen,
  ClipboardList,
  FileQuestion,
  TrendingUp,
  Flag,
  Calendar,
  CalendarClock,
  LogOut,
  BookOpen,
} from "lucide-react";

const navItems = [
  { href: "/teacher", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/teacher/students", icon: Users, label: "Students" },
  { href: "/teacher/materials", icon: FolderOpen, label: "Materials" },
  { href: "/teacher/assignments", icon: ClipboardList, label: "Assignments" },
  { href: "/teacher/exams", icon: FileQuestion, label: "Exams" },
  { href: "/teacher/progress", icon: TrendingUp, label: "Progress" },
  { href: "/teacher/milestones", icon: Flag, label: "Milestones" },
  { href: "/teacher/routine", icon: CalendarClock, label: "Routine" },
  { href: "/teacher/events", icon: Calendar, label: "Events" },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function TeacherSidebar({ open, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();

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
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-semibold text-gray-900 text-sm">EduPortal</p>
            <p className="text-xs text-indigo-600 font-medium">Teacher</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 overflow-y-auto">
          <ul className="flex flex-col gap-0.5">
            {navItems.map(({ href, icon: Icon, label }) => {
              const active =
                href === "/teacher" ? pathname === "/teacher" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onClose}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                      active
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", active ? "text-indigo-600" : "text-gray-400")} />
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
