"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Gauge, PiggyBank } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency } from "@/lib/format";

const SAVINGS_OPTIONS = [15, 20, 25, 30] as const;

export function SavingsGoalCard() {
  const {
    savingsGoalPercent,
    setSavingsGoalPercent,
    savingsGoalAmount,
    expenseRatio,
    monthlyExpenses,
    monthlyIncome,
  } = useFaro();

  // Dynamic thresholds based on the user's chosen savings goal:
  // Example for 20% savings -> spend limit is 80%:
  //   Green:  0% - 60%  (<= redThreshold - 20)
  //   Amber: 61% - 79%  (between greenThreshold and redThreshold)
  //   Red:   80% - 100% (>= redThreshold)
  const redThreshold = 100 - savingsGoalPercent;
  const greenThreshold = Math.max(20, redThreshold - 20);
  const clamped = Math.min(100, Math.max(0, expenseRatio));

  const hasIncome = monthlyIncome > 0;

  const status = !hasIncome
    ? {
        badge: "Sin ingresos aún",
        title: "Empieza tu mes",
        message: `Registra tu primer ingreso del mes para medir tu avance hacia tu meta del ${savingsGoalPercent}% de ahorro.`,
        barClass: "bg-slate-300",
        badgeClass: "bg-slate-100 text-faro-slate border-slate-200",
        boxClass: "bg-faro-bg border-slate-200/80 text-faro-slate",
        Icon: PiggyBank,
      }
    : expenseRatio >= redThreshold
    ? {
        badge: `Superaste el ${redThreshold}%`,
        title: "Meta en riesgo",
        message: `Has gastado el ${expenseRatio}% de tus ingresos del mes. Ajusta tus gastos para proteger tu meta del ${savingsGoalPercent}% de ahorro.`,
        barClass: "bg-faro-red",
        badgeClass: "bg-faro-red-light text-faro-red border-red-200",
        boxClass: "bg-faro-red-light/70 border-red-200 text-faro-red",
        Icon: AlertTriangle,
      }
    : expenseRatio > greenThreshold
    ? {
        badge: `Zona de alerta (${greenThreshold + 1}%–${redThreshold - 1}%)`,
        title: "Cerca del límite",
        message: `Llevas ${expenseRatio}% gastado este mes. Cuida tus gastos variables para no comprometer tu meta del ${savingsGoalPercent}% de ahorro.`,
        barClass: "bg-faro-amber",
        badgeClass: "bg-faro-cream text-amber-800 border-amber-200",
        boxClass: "bg-faro-cream/70 border-amber-200 text-faro-navy",
        Icon: Gauge,
      }
    : {
        badge: `Saludable (≤ ${greenThreshold}%)`,
        title: "Excelente ritmo",
        message: `Estás protegiendo más del ${savingsGoalPercent}% para ahorro e inversión.`,
        barClass: "bg-faro-emerald",
        badgeClass: "bg-faro-emerald-light text-faro-emerald border-emerald-200",
        boxClass: "bg-faro-emerald-light/70 border-emerald-200 text-faro-emerald",
        Icon: CheckCircle2,
      };

  const StatusIcon = status.Icon;

  return (
    <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-faro-card border border-slate-100 space-y-4">
      {/* Header + Savings Goal Selector */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-xl bg-faro-cream text-faro-navy flex items-center justify-center">
              <PiggyBank className="w-4 h-4 text-faro-amber-dark" />
            </span>
            <h3 className="text-sm font-extrabold text-faro-navy">
              Meta de ahorro
            </h3>
          </div>
          <p className="text-xs text-faro-slate mt-1">
            Elegiste ahorrar el{" "}
            <strong className="text-faro-navy tabular-money">
              {savingsGoalPercent}%
            </strong>{" "}
            de tus ingresos{" "}
            {hasIncome && (
              <span className="tabular-money text-faro-emerald font-semibold">
                ({formatCurrency(savingsGoalAmount)} este mes)
              </span>
            )}
          </p>
        </div>

        {/* 15% / 20% / 25% / 30% Picker */}
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-faro-bg border border-slate-200/80">
          {SAVINGS_OPTIONS.map((pct) => {
            const active = savingsGoalPercent === pct;
            return (
              <button
                key={pct}
                type="button"
                onClick={() => setSavingsGoalPercent(pct)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-extrabold tabular-money transition",
                  active
                    ? "bg-faro-navy text-white"
                    : "text-faro-slate hover:text-faro-navy"
                )}
              >
                {pct}%
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress Line with Dynamic Threshold Marker */}
      <div className="pt-5 pb-1">
        <div className="relative">
          <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                status.barClass
              )}
              style={{ width: `${clamped}%` }}
            />
          </div>

          {/* Dynamic max-spend threshold marker */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-faro-navy/80"
            style={{ left: `${redThreshold}%` }}
            title={`Límite de gasto: ${redThreshold}%`}
          />
          <span
            className="absolute -top-5 -translate-x-1/2 text-[10px] font-extrabold text-faro-navy tabular-money whitespace-nowrap"
            style={{ left: `${redThreshold}%` }}
          >
            Tope {redThreshold}%
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5 text-xs">
          <span className="text-faro-slate tabular-money">
            Gastado hasta hoy:{" "}
            <strong className="text-faro-ink">{expenseRatio}%</strong> (
            {formatCurrency(monthlyExpenses)} / {formatCurrency(monthlyIncome)})
          </span>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border",
              status.badgeClass
            )}
          >
            <StatusIcon className="w-3.5 h-3.5" />
            {status.badge}
          </span>
        </div>
      </div>

      {/* Accompanying Message */}
      <div
        className={cn(
          "rounded-2xl border px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5",
          status.boxClass
        )}
      >
        <StatusIcon className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          <strong>{status.title}:</strong> {status.message}
        </p>
      </div>
    </section>
  );
}
