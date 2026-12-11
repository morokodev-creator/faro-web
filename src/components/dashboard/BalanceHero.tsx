"use client";

import React from "react";
import { ArrowDownRight, ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { formatCurrency } from "@/lib/format";

export function BalanceHero() {
  const {
    totalBalance,
    freeToSpend,
    monthlyIncome,
    monthlyExpenses,
    savingsGoalAmount,
    savingsGoalPercent,
  } = useFaro();

  const isHealthy = freeToSpend >= 0;

  return (
    <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
      {/* Primary Navy Card: Saldo Total */}
      <div className="md:col-span-7 relative overflow-hidden rounded-3xl bg-faro-navy text-white p-6 shadow-faro-elevated">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-faro-cobalt/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-faro-amber/15 blur-2xl"
        />

        <div className="relative z-10 flex flex-col justify-between h-full gap-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-300 tracking-wide">
                Saldo total consolidado
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-money mt-1">
                {formatCurrency(totalBalance)}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-faro-amber border border-white/10">
              <ShieldCheck className="w-3.5 h-3.5" />
              PEN (S/)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10">
            <div className="rounded-2xl bg-white/5 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <span className="w-5 h-5 rounded-full bg-faro-emerald/20 text-emerald-300 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
                Ingresos del mes
              </div>
              <p className="text-base sm:text-lg font-bold tabular-money text-emerald-300 mt-1">
                {formatCurrency(monthlyIncome)}
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
                <span className="w-5 h-5 rounded-full bg-red-500/20 text-red-300 flex items-center justify-center">
                  <ArrowDownRight className="w-3.5 h-3.5" />
                </span>
                Gastos del mes
              </div>
              <p className="text-base sm:text-lg font-bold tabular-money text-white mt-1">
                {formatCurrency(monthlyExpenses)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Highlighted Cream/Amber Card: Libre para Gastar */}
      <div className="md:col-span-5 rounded-3xl bg-faro-cream border border-amber-200/80 p-6 shadow-faro-card flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-faro-navy">
              <Sparkles className="w-3.5 h-3.5 text-faro-amber-dark" />
              Libre para Gastar
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/80 text-faro-navy tabular-money">
              Meta {savingsGoalPercent}% ahorro
            </span>
          </div>

          <p
            className={`text-3xl font-extrabold tracking-tight tabular-money mt-2.5 ${
              isHealthy ? "text-faro-navy" : "text-faro-red"
            }`}
          >
            {formatCurrency(freeToSpend)}
          </p>
          <p className="text-xs text-faro-slate mt-1 leading-relaxed">
            {monthlyIncome === 0
              ? "Registra tu primer ingreso del mes para calcular tu margen libre."
              : isHealthy
              ? "Disponible este mes sin tocar tu meta de ahorro."
              : "Superaste tu margen libre. Ajusta tus gastos variables esta semana."}
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-amber-300/60 space-y-1.5 text-xs">
          <div className="flex items-center justify-between text-faro-slate">
            <span>Ahorro protegido ({savingsGoalPercent}%)</span>
            <span className="font-bold text-faro-emerald tabular-money">
              -{formatCurrency(savingsGoalAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between text-faro-slate">
            <span>Gastos del mes actual</span>
            <span className="font-bold text-faro-ink tabular-money">
              -{formatCurrency(monthlyExpenses)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
