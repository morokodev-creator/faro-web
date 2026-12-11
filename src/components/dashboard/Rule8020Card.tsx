"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ChevronRight, Gauge } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency } from "@/lib/format";

export function Rule8020Card() {
  const { expenseRatio, monthlyExpenses, monthlyIncome } = useFaro();

  const clamped = Math.min(100, Math.max(0, expenseRatio));

  const status =
    expenseRatio > 80
      ? {
          label: "Excediste el 80%",
          barClass: "bg-faro-red",
          badgeClass: "bg-faro-red-light text-faro-red border-red-200",
          Icon: AlertTriangle,
          hint: "Tus gastos superaron la regla 80/20. Revisa tus presupuestos.",
        }
      : expenseRatio >= 68
      ? {
          label: "Cerca del límite 80%",
          barClass: "bg-faro-amber",
          badgeClass: "bg-faro-cream text-amber-800 border-amber-200",
          Icon: Gauge,
          hint: "Estás acercándote al 80% de tus ingresos. Cuida los gastos hormiga.",
        }
      : {
          label: "Saludable (< 80%)",
          barClass: "bg-faro-emerald",
          badgeClass: "bg-faro-emerald-light text-faro-emerald border-emerald-200",
          Icon: CheckCircle2,
          hint: "Excelente ritmo: estás protegiendo más del 20% para ahorro e inversión.",
        };

  const StatusIcon = status.Icon;

  return (
    <section className="bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-extrabold text-faro-navy">
            Indicador Regla 80/20
          </h3>
          <p className="text-xs text-faro-slate">
            80% máximo para gastos · 20% mínimo para tu futuro
          </p>
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border",
            status.badgeClass
          )}
        >
          <StatusIcon className="w-3.5 h-3.5" />
          {status.label}
        </span>
      </div>

      {/* Progress Bar with 80% Marker */}
      <div className="relative mt-4 mb-2">
        <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-500", status.barClass)}
            style={{ width: `${clamped}%` }}
          />
        </div>
        {/* 80% threshold marker */}
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-faro-navy/70"
          style={{ left: "80%" }}
          title="Límite 80%"
        />
        <span
          className="absolute -top-5 -translate-x-1/2 text-[10px] font-bold text-faro-navy tabular-money"
          style={{ left: "80%" }}
        >
          80%
        </span>
      </div>

      <div className="flex items-center justify-between text-xs mt-3">
        <span className="text-faro-slate tabular-money">
          Gastado:{" "}
          <strong className="text-faro-ink">{expenseRatio}%</strong> (
          {formatCurrency(monthlyExpenses)} / {formatCurrency(monthlyIncome)})
        </span>
        <Link
          href="/budgets"
          className="inline-flex items-center gap-0.5 font-bold text-faro-cobalt hover:underline"
        >
          Ver presupuestos
          <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <p className="text-[11px] text-slate-500 mt-1.5">{status.hint}</p>
    </section>
  );
}
