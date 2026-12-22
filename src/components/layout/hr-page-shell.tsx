"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getStoredToken } from "@/lib/auth";
import { AdminSidebar, type NavItem } from "@/components/layout/admin-sidebar";
import { AdminTopBar } from "@/components/layout/admin-topbar";
import { isManagerRole, useManagerContext } from "@/lib/manager";
import { isHrRole } from "@/lib/hr";

const HR_NAV: NavItem[] = [
  { label: "Dashboard", href: "/hr", icon: "grid", live: true },
  { label: "Staff", href: "/hr/staff", icon: "users", live: true },
  { label: "Leave Management", href: "/hr/leave", icon: "doc", live: true },
  { label: "Off Boarding", href: "/hr/offboarding", icon: "box", live: true },
  { label: "My Assets", href: "/hr/assets", icon: "wrench", live: true },
  { label: "Report an Issue", href: "/hr/report-issue", icon: "doc", live: true },
];

// Frame for the HR screens: sign-in gate, role check (other roles are sent
// to their own area), HR sidebar, top bar and title block.
export function HrPageShell({
  title,
  description,
  crumbs,
  actions,
  search,
  onSearchChange,
  searchPlaceholder = "Search employees, IDs, branches, leave…",
  hideAddEmployee,
  children,
}: {
  title: string;
  description: string;
  crumbs?: { label: string; href?: string }[];
  actions?: React.ReactNode;
  search?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  hideAddEmployee?: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const ctx = useManagerContext();

  useEffect(() => {
    if (!getStoredToken()) {
      router.replace("/login");
      return;
    }
    if (ctx.loading || isHrRole(ctx.role) || ctx.role === "admin") return;
    if (isManagerRole(ctx.role)) router.replace("/manager");
    else router.replace("/dashboard");
  }, [ctx.loading, ctx.role, router]);

  if (ctx.loading || !(isHrRole(ctx.role) || ctx.role === "admin")) return null;

  return (
    <div className="flex min-h-[calc(100vh-0px)] bg-[#EFF1F6]">
      <AdminSidebar items={HR_NAV} />
      <div className="min-w-0 flex-1 px-4 pt-2 pb-4 sm:px-6 sm:pt-4 sm:pb-8 lg:ml-60">
        <div className="mx-auto max-w-6xl">
          <div className="sticky top-12 z-20 bg-[#EFF1F6] pb-2 lg:top-0">
            <AdminTopBar
              roleLabel="HR"
              showNotifications={false}
              search={search}
              onSearchChange={onSearchChange}
              searchPlaceholder={searchPlaceholder}
            />
          </div>
          <header className="mt-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              {crumbs && (
                <p className="mb-1 text-xs text-slate-500">
                  {crumbs.map((c, i) => (
                    <span key={c.label}>
                      {i > 0 && <span className="mx-1.5">›</span>}
                      {c.href ? (
                        <Link href={c.href} className="hover:underline">
                          {c.label}
                        </Link>
                      ) : (
                        <span className="text-[#121B3B]">{c.label}</span>
                      )}
                    </span>
                  ))}
                </p>
              )}
              <h1 className="text-2xl font-bold text-[#121B3B]">{title}</h1>
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            </div>
            <div className="flex items-center gap-2">
              {actions}
              {!hideAddEmployee && (
                <Link
                  href="/hr/staff/new"
                  className="rounded-lg bg-telnet-primary px-4 py-2 text-sm font-semibold text-white hover:bg-telnet-primaryHover"
                >
                  + Add Employee
                </Link>
              )}
            </div>
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}
