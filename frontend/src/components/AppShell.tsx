"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BrainCircuit,
  History,
  LayoutDashboard,
  LogOut,
  Network,
  PlusCircle,
  Settings,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/create-viva", label: "Start Viva", icon: PlusCircle },
  { href: "/knowledge-map", label: "Knowledge Map", icon: Network },
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#07090f] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-400 text-sm">
          <div className="h-4 w-4 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
          Loading VivaLoop workspace...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-white/[0.08] bg-[#0a0d15] flex flex-col justify-between">
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06]">
            <Link href="/dashboard" className="flex items-center gap-2.5 group">
              <div className="h-8 w-8 rounded-lg bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400 group-hover:bg-violet-600/30 transition">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <span className="font-semibold tracking-tight text-slate-100">VivaLoop</span>
            </Link>
            {user.is_demo && (
              <span className="text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Demo
              </span>
            )}
          </div>

          <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-violet-600/15 text-violet-200 border border-violet-500/30"
                      : "text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-violet-400" : "text-slate-500"}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:block p-4 border-t border-white/[0.06] space-y-3">
          <Link
            href="/create-viva"
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition shadow-sm shadow-violet-950/50"
          >
            <Sparkles className="h-4 w-4" />
            Start New Viva
          </Link>

          <div className="flex items-center justify-between pt-1">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-200 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
            <button
              onClick={() => {
                logout();
                router.push("/");
              }}
              title="Sign out"
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-white/[0.05] transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        {user.is_demo && (
          <div className="px-6 py-2 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-200/90 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Demo Mode Active:</strong> Sample history &amp; knowledge map data are preloaded. New vivas you take are evaluated in real time.
            </span>
            <Link href="/auth?mode=signup" className="underline hover:text-white font-medium">
              Create Personal Account
            </Link>
          </div>
        )}
        <div className="flex-1 p-5 md:p-8 max-w-7xl w-full mx-auto">{children}</div>
      </main>
    </div>
  );
}

