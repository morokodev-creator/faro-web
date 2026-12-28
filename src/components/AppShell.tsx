"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Calculator,
  Home,
  Lock,
  LogIn,
  LogOut,
  PieChart,
  Plus,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn } from "@/lib/format";
import { QuickAddModal } from "./QuickAddModal";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Inicio", mobileLabel: "Inicio", icon: Home, showOnMobile: true, proOnly: false },
  { href: "/accounts", label: "Mis Cuentas", mobileLabel: "Cuentas", icon: Wallet, showOnMobile: true, proOnly: false },
  { href: "/movements", label: "Mis Movimientos", mobileLabel: "Historial", icon: BarChart3, showOnMobile: true, proOnly: false },
  { href: "/budgets", label: "Presupuestos", mobileLabel: "Presup.", icon: PieChart, showOnMobile: true, proOnly: false },
  { href: "/savings-rates", label: "Ahorros Top 5", mobileLabel: "Ahorros", icon: TrendingUp, showOnMobile: true, proOnly: false },
  { href: "/savings-rates#simulador", label: "Simulador", mobileLabel: "Simulador", icon: Calculator, showOnMobile: false, proOnly: true },
  { href: "/quick-add", label: "Registro", mobileLabel: "Registro", icon: Zap, showOnMobile: false, proOnly: false },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isAdmin, setQuickAddOpen, signOut } = useFaro();

  const navItems = isAdmin
    ? [
        ...NAV_ITEMS,
        {
          href: "/admin",
          label: "Admin",
          mobileLabel: "Admin",
          icon: ShieldCheck,
          showOnMobile: false,
          proOnly: false,
        },
      ]
    : NAV_ITEMS;

  const mobileNavItems = navItems.filter((i) => i.showOnMobile);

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
            href="/dashboard"
            className="block rounded-2xl bg-white px-3.5 py-2.5 mb-8"
          >
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="w-full h-auto object-contain"
            />
          </Link>

          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              const isLockedPro = item.proOnly && !isAdmin;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition",
                    active
                      ? "bg-white/12 text-white shadow-sm"
                      : isLockedPro
                      ? "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        active ? "text-faro-amber" : "text-slate-400"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>

                  {isLockedPro && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-faro-amber/15 text-faro-amber text-[10px] font-extrabold tracking-wide shrink-0">
                      <Lock className="w-2.5 h-2.5" />
                      PRO
                    </span>
                  )}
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

          {!isAdmin && (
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
          <Link href="/dashboard" className="flex items-center">
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="h-9 w-auto object-contain rounded-lg"
            />
          </Link>

          <div className="flex items-center gap-2">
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
                className="text-xs font-bold text-faro-navy bg-white border border-slate-200 px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-2xs"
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

      {/* Mobile Floating "+" Action Button & Bottom Nav */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40">
        {/* Floating + button centered/elevated */}
        <button
          type="button"
          onClick={() => setQuickAddOpen(true)}
          aria-label="Registrar movimiento rápido"
          className="fixed bottom-16 right-4 z-50 w-14 h-14 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy flex items-center justify-center transition active:scale-95 ring-4 ring-faro-bg"
        >
          <Plus className="w-7 h-7 stroke-[2.75]" />
        </button>

        <nav
          className={cn(
            "bg-white/95 backdrop-blur-md border-t border-slate-200/80 px-2 pt-2 safe-bottom grid",
            mobileNavItems.length === 5 ? "grid-cols-5" : "grid-cols-4"
          )}
        >
          {mobileNavItems.map((item) => {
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
      </div>

      <QuickAddModal />
    </div>
  );
}
