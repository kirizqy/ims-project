"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { appIcon, fallbackPageIcon, navItems } from "./nav-items";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading, logout, token, user } = useAuth();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const visibleNavItems = getVisibleNavItems(user?.role);
  const activeItem =
    visibleNavItems.find((item) => item.href === pathname) ?? visibleNavItems[0];
  const PageIcon = activeItem?.icon ?? fallbackPageIcon;

  useEffect(() => {
    if (!isLoading && !token) {
      router.replace("/login");
    }
  }, [isLoading, router, token]);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Memuat...
      </div>
    );
  }

  if (!token) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <SidebarContent pathname={pathname} role={user?.role} />
      </aside>

      {isMobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Tutup menu"
            className="absolute inset-0 bg-slate-950/30"
            onClick={() => setIsMobileOpen(false)}
            type="button"
          />
          <aside className="relative h-full w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl">
            <div className="absolute right-3 top-3">
              <Button
                aria-label="Tutup sidebar"
                onClick={() => setIsMobileOpen(false)}
                size="icon"
                type="button"
                variant="ghost"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            <SidebarContent pathname={pathname} role={user?.role} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              aria-label="Buka sidebar"
              className="lg:hidden"
              onClick={() => setIsMobileOpen(true)}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <span className="hidden h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 sm:flex">
              <PageIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold">
                {activeItem.title}
              </h1>
              <p className="truncate text-xs text-slate-500">
                Inventory System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium">{user?.name ?? "Admin"}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <Button onClick={handleLogout} size="sm" type="button" variant="outline">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </header>

        <main className="px-4 py-6 lg:px-6">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({
  pathname,
  role,
}: {
  pathname: string;
  role?: "PUSAT" | "CABANG";
}) {
  const AppIcon = appIcon;
  const visibleNavItems = getVisibleNavItems(role);

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
        <span className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-950 text-white">
          <AppIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold">IMS Admin</p>
          <p className="text-xs text-slate-500">Inventory System</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950",
                isActive && "bg-slate-100 text-slate-950",
              )}
              href={item.href}
              key={item.href}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.title}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

function getVisibleNavItems(role?: "PUSAT" | "CABANG") {
  return navItems
    .filter((item) => {
      if (role !== "PUSAT") {
        return true;
      }

      return !["/stok-masuk", "/stok-keluar", "/penyesuaian-stok"].includes(
        item.href,
      );
    })
    .map((item) => {
      if (item.href === "/user" && role === "CABANG") {
        return {
          ...item,
          title: "Cabang",
        };
      }

      if (item.href === "/user" && role === "PUSAT") {
        return {
          ...item,
          title: "User Cabang",
        };
      }

      return item;
    });
}
