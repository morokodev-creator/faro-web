"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Award,
  BarChart3,
  Home,
  LogIn,
  LogOut,
  PieChart,
  Plus,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn } from "@/lib/format";
import { QuickAddModal } from "./QuickAddModal";

const USER_NAV_ITEMS = [
  { href: "/dashboard", label: "Inicio", mobileLabel: "Inicio", icon: Home, showOnMobile: true },
  { href: "/accounts", label: "Mis Cuentas", mobileLabel: "Cuentas", icon: Wallet, showOnMobile: true },
  { href: "/movements", label: "Mis Movimientos", mobileLabel: "Historial", icon: BarChart3, showOnMobile: true },
  { href: "/budgets", label: "Presupuestos", mobileLabel: "Presup.", icon: PieChart, showOnMobile: true },
  { href: "/savings-rates", label: "Ahorros Top 5", mobileLabel: "Ahorros", icon: TrendingUp, showOnMobile: true },
  { href: "/quick-add", label: "Registro", mobileLabel: "Registro", icon: Zap, showOnMobile: false },
];

const ADMIN_NAV_ITEMS = [
  { href: "/admin?tab=savings", tabKey: "savings", label: "Guía de Ahorros", mobileLabel: "Ahorros", icon: Award },
  { href: "/admin?tab=users", tabKey: "users", label: "Usuarios", mobileLabel: "Usuarios", icon: Users },
];

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isAdmin, setQuickAddOpen, signOut } = useFaro();

  const isAdminView = pathname.startsWith("/admin");
  const activeAdminTab = searchParams.get("tab") || "savings";

  const mobileUserItems = USER_NAV_ITEMS.filter((i) => i.showOnMobile);

  const userName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Usuario";

  return (
    <div className="min-h-screen bg-faro-bg flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-faro-navy text-white px-5 py-6 justify-between">
        <div>
          <Link
            href={isAdminView ? "/admin?tab=savings" : "/dashboard"}
            className="block rounded-2xl bg-white px-3.5 py-2.5 mb-6"
          >
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="w-full h-auto object-contain"
            />
          </Link>

          {isAdminView ? (
            <>
              <div className="px-3 mb-3 flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-faro-amber">
                <ShieldCheck className="w-3.5 h-3.5" />
                Modo Administrador
              </div>

              <nav className="space-y-1.5">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeAdminTab === item.tabKey;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition",
                        active
                          ? "bg-white/12 text-white shadow-sm"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0",
                          active ? "text-faro-amber" : "text-slate-400"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </>
          ) : (
            <>
              <nav className="space-y-1.5">
                {USER_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition",
                        active
                          ? "bg-white/12 text-white shadow-sm"
                          : "text-slate-300 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0",
                          active ? "text-faro-amber" : "text-slate-400"
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                className="mt-6 w-full py-3 px-4 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-sm flex items-center justify-center gap-2 transition"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                Nuevo movimiento
              </button>
            </>
          )}
        </div>

        {/* Compact Bottom User Card (CapCut-style) */}
        <div className="rounded-2xl bg-faro-navy-light/80 border border-white/10 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white/10 text-faro-amber font-extrabold text-xs flex items-center justify-center shrink-0 uppercase">
                {userName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{userName}</p>
                <p className="text-[10px] text-slate-400 truncate">
                  {user ? user.email : "Plan Freemium"}
                </p>
              </div>
            </div>
            {user ? (
              <button
                type="button"
                onClick={signOut}
                title="Cerrar sesión"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <Link
                href="/auth/login"
                title="Iniciar sesión"
                className="p-1.5 rounded-lg text-faro-amber hover:bg-white/10 transition shrink-0"
              >
                <LogIn className="w-4 h-4" />
              </Link>
            )}
          </div>

          {isAdmin ? (
            isAdminView ? (
              <Link
                href="/dashboard"
                className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs text-center transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver a mi Faro
              </Link>
            ) : (
              <Link
                href="/admin?tab=savings"
                className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs text-center transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Panel Admin
              </Link>
            )
          ) : (
            <Link
              href="/savings-rates#simulador"
              className="block w-full py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs text-center transition"
            >
              Unirse a Pro
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 bg-faro-bg/90 backdrop-blur-md border-b border-slate-200/70 px-4 py-3 flex items-center justify-between">
          <Link
            href={isAdminView ? "/admin?tab=savings" : "/dashboard"}
            className="flex items-center"
          >
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="h-9 w-auto object-contain rounded-lg"
            />
          </Link>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link
                href={isAdminView ? "/dashboard" : "/admin?tab=savings"}
                className="text-xs font-extrabold text-faro-navy bg-faro-amber px-3 py-1.5 rounded-full flex items-center gap-1"
              >
                {isAdminView ? (
                  <>
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Mi Faro
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin
                  </>
                )}
              </Link>
            )}

            {user ? (
              <button
                type="button"
                onClick={signOut}
                className="text-xs font-semibold text-faro-slate bg-white border border-slate-200 px-3 py-1.5 rounded-full flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Salir
              </button>
            ) : (
              <Link
                href="/auth/login"
                className="text-xs font-bold text-faro-navy bg-white border border-slate-200 px-3 py-1.5 rounded-full flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5 text-faro-cobalt" />
                Ingresar
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-28 lg:py-8">
          {children}
        </main>
      </div>

      {/* Mobile Floating "+" Action Button (hidden in Admin mode) & Bottom Nav */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40">
        {!isAdminView && (
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            aria-label="Registrar movimiento rápido"
            className="fixed bottom-16 right-4 z-50 w-14 h-14 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy flex items-center justify-center transition active:scale-95 ring-4 ring-faro-bg"
          >
            <Plus className="w-7 h-7 stroke-[2.75]" />
          </button>
        )}

        {isAdminView ? (
          <nav className="bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 pt-2 safe-bottom grid grid-cols-3">
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeAdminTab === item.tabKey;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold transition",
                    active ? "text-faro-navy" : "text-slate-400"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 mb-0.5",
                      active ? "text-faro-cobalt" : "text-slate-400"
                    )}
                  />
                  <span>{item.mobileLabel}</span>
                </Link>
              );
            })}
            <Link
              href="/dashboard"
              className="flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold text-slate-400"
            >
              <ArrowLeft className="w-5 h-5 mb-0.5 text-slate-400" />
              <span>Mi Faro</span>
            </Link>
          </nav>
        ) : (
          <nav className="bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 pt-2 safe-bottom grid grid-cols-5">
            {mobileUserItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold transition",
                    active ? "text-faro-navy" : "text-slate-400"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 mb-0.5",
                      active ? "text-faro-cobalt" : "text-slate-400"
                    )}
                  />
                  <span>{item.mobileLabel}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      <QuickAddModal />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-faro-bg" />}>
      <AppShellInner>{children}</AppShellInner>
    </Suspense>
  );
}
