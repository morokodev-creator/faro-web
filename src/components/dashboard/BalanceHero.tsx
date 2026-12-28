"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight, ShieldCheck, Wallet } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency } from "@/lib/format";

export function BalanceHero() {
  const { totalBalance, monthlyIncome, monthlyExpenses } = useFaro();
  const monthlyBalance = monthlyIncome - monthlyExpenses;

  return (
    <section className="relative overflow-hidden rounded-3xl bg-faro-navy text-white p-6 shadow-faro-elevated">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 rounded-full bg-faro-cobalt/25 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-faro-amber/15 blur-2xl"
      />

      <div className="relative z-10 space-y-5">
        {/* Top Row: Saldo Total Consolidado */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-300 tracking-wide">
              Saldo total consolidado
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-money mt-1">
              {formatCurrency(totalBalance)}
            </h2>
            <p className="text-[11px] text-slate-300/90 mt-1">
              Saldo inicial + movimientos acumulados
            </p>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-faro-amber border border-white/10 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            PEN (S/)
          </span>
        </div>

        {/* Ordered grid: 1. Ingresos del mes, 2. Gastos del mes, 3. Saldo del mes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/10">
          <div className="rounded-2xl bg-white/5 px-4 py-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="w-5 h-5 rounded-full bg-faro-emerald/20 text-emerald-300 flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
              Ingresos del mes
            </div>
            <p className="text-lg sm:text-xl font-bold tabular-money text-emerald-300 mt-1">
              {formatCurrency(monthlyIncome)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 px-4 py-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="w-5 h-5 rounded-full bg-red-500/20 text-red-300 flex items-center justify-center">
                <ArrowDownRight className="w-3.5 h-3.5" />
              </span>
              Gastos del mes
            </div>
            <p className="text-lg sm:text-xl font-bold tabular-money text-white mt-1">
              {formatCurrency(monthlyExpenses)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/8 px-4 py-3 border border-white/10">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className="w-5 h-5 rounded-full bg-faro-amber/20 text-faro-amber flex items-center justify-center">
                <Wallet className="w-3.5 h-3.5" />
              </span>
              Saldo del mes
            </div>
            <p
              className={cn(
                "text-lg sm:text-xl font-extrabold tabular-money mt-1",
                monthlyBalance > 0
                  ? "text-emerald-300"
                  : monthlyBalance < 0
                  ? "text-red-300"
                  : "text-white"
              )}
            >
              {monthlyBalance > 0 ? "+" : ""}
              {formatCurrency(monthlyBalance)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
