"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Command,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Terminal,
  X,
} from "lucide-react";
import { NAV_ITEMS } from "@/lib/nav";
import { usePersonalOS } from "@/lib/data/os-store";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { cn } from "@/components/ui/primitives";

const MOBILE_TABS = ["overview", "academics", "dsa", "workouts", "productivity"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    state,
    syncMode,
    user,
    supabaseConfigured,
    toast,
    clearToast,
    updateProfile,
  } = usePersonalOS();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Register Service Worker for PWA installability
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl + K for Search, G + key for Quick Nav
  useEffect(() => {
    let gPressedAt = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (isInput) return;

      const key = e.key.toLowerCase();
      const now = Date.now();
      if (key === "g") {
        gPressedAt = now;
        return;
      }
      if (now - gPressedAt < 900) {
        gPressedAt = 0;
        const map: Record<string, string> = {
          o: "/",
          a: "/academics",
          d: "/dsa",
          p: "/projects",
          w: "/workouts",
          n: "/nutrition",
          t: "/productivity",
          c: "/calendar",
        };
        if (map[key]) {
          e.preventDefault();
          router.push(map[key]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  const groups: Array<"Core" | "Engineering" | "Health" | "System"> = [
    "Core",
    "Engineering",
    "Health",
    "System",
  ];

  const renderSyncBadge = () => {
    if (!supabaseConfigured) {
      return (
        <Link
          href="/settings"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-surface-2 px-2.5 py-1 text-xs text-secondary hover:text-primary"
          title="Running in local persistence mode. Connect Supabase in .env.local or Settings."
        >
          <CloudOff className="h-3.5 w-3.5 text-amber-400" />
          <span>Local Mode</span>
        </Link>
      );
    }
    if (!user) {
      return (
        <Link
          href="/auth"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#a3e635]/30 bg-accent-muted px-2.5 py-1 text-xs font-medium text-accent hover:brightness-110"
        >
          <Cloud className="h-3.5 w-3.5" />
          <span>Sign In (Supabase)</span>
        </Link>
      );
    }
    return (
      <Link
        href="/settings"
        className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-surface-2 px-2.5 py-1 text-xs text-secondary hover:text-primary"
      >
        <Cloud
          className={cn(
            "h-3.5 w-3.5",
            syncMode === "error" ? "text-rose-400" : "text-accent"
          )}
        />
        <span>{syncMode === "syncing" ? "Syncing..." : "Cloud Synced"}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen flex bg-app text-primary">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-subtle bg-surface/95 sticky top-0 h-screen shrink-0 transition-all duration-200",
          collapsed ? "w-[72px]" : "w-64"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-subtle px-3.5">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-[#09090b] font-bold shadow-sm">
              <Terminal className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <div className="text-sm font-bold tracking-tight text-primary">
                  PERSONAL OS
                </div>
                <div className="text-[10px] font-mono text-muted uppercase tracking-wider">
                  Command Center
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-muted hover:text-primary hover-surface cursor-pointer"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
          {groups.map((group) => {
            const items = NAV_ITEMS.filter((i) => i.group === group);
            return (
              <div key={group}>
                {!collapsed && (
                  <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted">
                    {group}
                  </div>
                )}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active =
                      item.href === "/"
                        ? pathname === "/"
                        : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                          active
                            ? "bg-accent-muted text-accent border border-[#a3e635]/25"
                            : "text-secondary hover:text-primary hover-surface border border-transparent"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={cn(
                              "h-4 w-4 shrink-0",
                              active ? "text-accent" : "text-muted"
                            )}
                          />
                          {!collapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </span>
                        {!collapsed && item.shortcut && (
                          <span className="text-[10px] font-mono text-muted">
                            {item.shortcut}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="border-t border-subtle p-3">
            <div className="rounded-xl border border-subtle bg-surface-2 p-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-primary truncate">
                  {state.profile.full_name}
                </span>
                <Sparkles className="h-3.5 w-3.5 text-accent shrink-0" />
              </div>
              <div className="mt-0.5 truncate text-[11px] text-muted">
                {state.profile.target_role}
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-surface border-r border-strong flex flex-col h-full">
            <div className="flex h-14 items-center justify-between border-b border-subtle px-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-[#09090b]">
                  <Terminal className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold">PERSONAL OS</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-muted hover:text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                      active
                        ? "bg-accent-muted text-accent"
                        : "text-secondary hover:text-primary hover-surface"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-subtle bg-app/85 backdrop-blur-md px-4 md:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-secondary hover:text-primary hover-surface"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 rounded-lg border border-subtle bg-surface px-3 py-1.5 text-xs text-muted hover:text-primary hover:border-strong transition-colors w-44 sm:w-72 cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Search OS modules...</span>
              <span className="ml-auto hidden sm:inline-flex items-center gap-0.5 rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-mono text-muted">
                <Command className="h-2.5 w-2.5" />K
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {renderSyncBadge()}

            <Link
              href="/dsa"
              className="hidden md:inline-flex items-center gap-1 rounded-lg border border-subtle bg-surface px-2.5 py-1.5 text-xs text-secondary hover:text-primary hover-surface"
            >
              <Plus className="h-3.5 w-3.5 text-accent" />
              <span>Log DSA</span>
            </Link>

            <Link
              href="/nutrition"
              className="hidden md:inline-flex items-center gap-1 rounded-lg border border-subtle bg-surface px-2.5 py-1.5 text-xs text-secondary hover:text-primary hover-surface"
            >
              <Plus className="h-3.5 w-3.5 text-accent" />
              <span>Log Meal</span>
            </Link>

            <button
              type="button"
              onClick={() =>
                updateProfile({
                  theme: state.profile.theme === "dark" ? "light" : "dark",
                })
              }
              className="rounded-lg border border-subtle bg-surface p-1.5 text-secondary hover:text-primary hover-surface cursor-pointer"
              title="Toggle Dark/Light Theme"
            >
              {state.profile.theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto animate-enter">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden flex items-center justify-around border-t border-subtle bg-surface/95 backdrop-blur-md h-16 px-1">
        {MOBILE_TABS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.id}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-2 py-1 rounded-lg text-[10px] font-medium",
                active ? "text-accent" : "text-muted"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Global Search Modal */}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex items-center gap-2.5 rounded-xl border border-strong bg-surface px-4 py-2.5 text-xs font-medium shadow-2xl animate-enter">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              toast.type === "success"
                ? "bg-accent"
                : toast.type === "error"
                ? "bg-rose-400"
                : "bg-sky-400"
            )}
          />
          <span className="text-primary">{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            className="text-muted hover:text-primary cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
