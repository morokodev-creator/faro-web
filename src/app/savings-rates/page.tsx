"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  Calculator,
  CheckCircle2,
  Crown,
  Loader2,
  Lock,
  Settings2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency } from "@/lib/format";
import type { Currency } from "@/lib/types";

type CurrencyFilter = "ALL" | Currency;

export default function SavingsRatesPage() {
  const { savingsProducts, dataLoading, isAdmin } = useFaro();
  const [currencyFilter, setCurrencyFilter] = useState<CurrencyFilter>("ALL");
  const [proClicked, setProClicked] = useState(false);

  // Admin / Pro Simulator state
  const [simAmount, setSimAmount] = useState<string>("5000");
  const [simMonths, setSimMonths] = useState<number>(12);

  const filteredRates = useMemo(() => {
    const base =
      currencyFilter === "ALL"
        ? savingsProducts
        : savingsProducts.filter((r) => r.currency === currencyFilter);
    return isAdmin ? base : base.slice(0, 5);
  }, [savingsProducts, currencyFilter, isAdmin]);

  const numericSimAmount = Math.max(0, parseFloat(simAmount) || 0);

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-emerald mb-1">
              <TrendingUp className="w-3.5 h-3.5" />
              Curado y verificado por FARO
            </div>
            <h1 className="text-2xl font-extrabold text-faro-navy tracking-tight">
              {isAdmin ? "Guía de Ahorros (Comparador Completo)" : "Guía de Ahorros (Top 5)"}
            </h1>
            <p className="text-xs text-faro-slate mt-0.5">
              {isAdmin
                ? "Vista de administrador con acceso total al comparador completo y simulador de rendimiento."
                : "Las 5 mejores opciones en Cuentas de Ahorro, DPF y CTS en Soles (PEN) y Dólares (USD) seleccionadas por nuestro equipo."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy text-xs font-extrabold transition"
              >
                <Settings2 className="w-3.5 h-3.5" />
                Gestionar tasas
              </Link>
            )}

            {/* Currency Filter Pills */}
            <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200">
              {(
                [
                  { id: "ALL", label: isAdmin ? "Todas" : "Top 5" },
                  { id: "PEN", label: "Soles (PEN)" },
                  { id: "USD", label: "Dólares (USD)" },
                ] as { id: CurrencyFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCurrencyFilter(tab.id)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-bold transition",
                    currencyFilter === tab.id
                      ? "bg-faro-navy text-white"
                      : "text-faro-slate hover:text-faro-navy"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ranking Container */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-faro-card border border-slate-100 space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-faro-amber-dark" />
              <h2 className="text-sm font-extrabold text-faro-navy">
                Ranking Oficial de Tasas (TREA %)
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {isAdmin ? `${filteredRates.length} productos activos` : "Actualizado por FARO"}
            </span>
          </div>

          {dataLoading && savingsProducts.length === 0 ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando ranking oficial...
            </div>
          ) : savingsProducts.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-bold text-faro-navy">
                Ranking en actualización
              </p>
              <p className="text-xs text-faro-slate max-w-md mx-auto">
                {isAdmin
                  ? "Todavía no has publicado tasas. Entra a Panel Admin para publicar el Top 5 oficial."
                  : "Nuestro equipo está actualizando las mejores tasas de Ahorro, DPF y CTS del mercado. Vuelve pronto para ver el Top 5 oficial de FARO."}
              </p>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 mt-2 px-4 py-2.5 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy text-xs font-extrabold transition"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Ir a publicar tasas en Admin
                </Link>
              )}
            </div>
          ) : filteredRates.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No hay productos publicados en {currencyFilter} por el momento.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRates.map((rate, index) => (
                <div
                  key={rate.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-faro-bg/80 border border-slate-100 hover:border-faro-cobalt/30 transition"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={cn(
                        "w-9 h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 tabular-money",
                        index === 0
                          ? "bg-faro-amber text-faro-navy"
                          : "bg-faro-navy text-white"
                      )}
                    >
                      #{index + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-extrabold text-faro-navy">
                          {rate.entity}
                        </h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-faro-slate">
                          {rate.product_type}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full",
                            rate.currency === "PEN"
                              ? "bg-faro-cobalt-light text-faro-cobalt"
                              : "bg-faro-emerald-light text-faro-emerald"
                          )}
                        >
                          {rate.currency}
                        </span>
                      </div>
                      <p className="text-xs text-faro-slate mt-0.5">
                        {rate.product_name}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11px] text-slate-500">
                        {rate.min_amount && <span>{rate.min_amount}</span>}
                        {rate.fsd_covered && (
                          <span className="inline-flex items-center gap-1 text-faro-emerald font-semibold">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Fondo Seguro de Depósitos
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        TREA anual
                      </p>
                      <p className="text-2xl font-extrabold text-faro-emerald tabular-money leading-tight">
                        {rate.trea.toFixed(2)}%
                      </p>
                    </div>
                    {rate.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-faro-cream text-faro-navy">
                        {rate.badge}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Admin gets unlocked Yield Simulator; regular users see Faro Pro CTA */}
        {isAdmin ? (
          <section
            id="simulador"
            className="bg-white rounded-3xl p-5 sm:p-6 shadow-faro-card border border-slate-100 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-faro-cream text-faro-navy flex items-center justify-center">
                  <Calculator className="w-4 h-4 text-faro-amber-dark" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold text-faro-navy">
                    Simulador de Rendimiento (Desbloqueado · Admin)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Calcula la ganancia estimada con las tasas publicadas
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-faro-navy text-faro-amber">
                ACCESO TOTAL
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-faro-slate mb-1">
                  Monto a invertir
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={simAmount}
                  onChange={(e) => setSimAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-bold text-faro-navy tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-faro-slate mb-1">
                  Plazo
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[3, 6, 12, 24].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSimMonths(m)}
                      className={cn(
                        "py-2.5 rounded-xl text-xs font-bold tabular-money transition",
                        simMonths === m
                          ? "bg-faro-navy text-white"
                          : "bg-slate-100 text-faro-slate hover:bg-slate-200"
                      )}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredRates.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {filteredRates.slice(0, 6).map((rate) => {
                  const years = simMonths / 12;
                  const finalAmount =
                    numericSimAmount * Math.pow(1 + rate.trea / 100, years);
                  const gain = finalAmount - numericSimAmount;
                  return (
                    <div
                      key={`sim-${rate.id}`}
                      className="p-3.5 rounded-2xl bg-faro-bg/80 border border-slate-100"
                    >
                      <p className="text-xs font-extrabold text-faro-navy truncate">
                        {rate.entity}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {rate.product_type} · {rate.trea.toFixed(2)}% TREA
                      </p>
                      <p className="text-base font-extrabold text-faro-emerald tabular-money mt-2">
                        +{formatCurrency(gain, rate.currency)}
                      </p>
                      <p className="text-[11px] text-faro-slate tabular-money">
                        Total: {formatCurrency(finalAmount, rate.currency)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <section
            id="simulador"
            className="rounded-3xl bg-faro-cream border-2 border-faro-amber/60 p-6 shadow-faro-card relative overflow-hidden"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-faro-navy text-faro-amber text-[11px] font-extrabold">
                  <Crown className="w-3.5 h-3.5" />
                  FARO PRO
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold text-faro-navy leading-snug">
                  Desbloquea el comparador completo y simulador de rendimiento con Faro Pro
                </h2>
                <p className="text-xs sm:text-sm text-faro-slate leading-relaxed">
                  Compara más de 40 bancos, cajas y financieras en tiempo real, calcula tus ganancias exactas a 90, 180 o 360 días y recibe alertas cuando suban las tasas.
                </p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-faro-navy">
                  <span className="inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-faro-amber-dark" />
                    Simulador compuesto PEN/USD
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-faro-amber-dark" />
                    Alertas de cambio de TREA
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                {proClicked ? (
                  <div className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-faro-navy text-white text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-faro-amber" />
                    ¡Te avisaremos en el lanzamiento Pro!
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setProClicked(true)}
                    className="w-full md:w-auto px-6 py-3.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-sm transition active:scale-[0.99]"
                  >
                    Probar Faro Pro
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
