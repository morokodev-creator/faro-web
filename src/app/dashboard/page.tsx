"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Plus, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BalanceHero } from "@/components/dashboard/BalanceHero";
import { Rule8020Card } from "@/components/dashboard/Rule8020Card";
import { AiQuickInput } from "@/components/dashboard/AiQuickInput";
import { AiSummaryCard } from "@/components/dashboard/AiSummaryCard";
import { AccountsList } from "@/components/dashboard/AccountsList";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { useFaro } from "@/context/FaroContext";

export default function DashboardPage() {
  const { user, setQuickAddOpen, savingsProducts, dataError } = useFaro();
  const firstName =
    user?.user_metadata?.full_name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Hola";

  const bestRate = savingsProducts[0];

  return (
    <AppShell>
      <div className="space-y-5">
        {dataError && (
          <div className="rounded-2xl bg-faro-red-light border border-red-200 p-4 flex items-start gap-2.5 text-xs text-faro-red">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Error al sincronizar con Supabase</p>
              <p className="mt-0.5">{dataError}</p>
            </div>
          </div>
        )}

        {/* Top Greeting Row */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-faro-cobalt">
              Resumen financiero · Mes actual
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-faro-navy tracking-tight">
              {firstName === "Hola" ? "¡Hola! Tu FARO está listo" : `¡Hola, ${firstName}!`}
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs transition"
          >
            <Plus className="w-4 h-4 stroke-[2.75]" />
            Registrar rápido
          </button>
        </div>

        {/* Saldo Total & Libre para Gastar */}
        <BalanceHero />

        {/* Regla 80/20 + Natural Language AI Input */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5">
            <Rule8020Card />
          </div>
          <div className="lg:col-span-7">
            <AiQuickInput />
          </div>
        </div>

        {/* Human AI Summary + Top Savings Teaser */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7">
            <AiSummaryCard />
          </div>
          <div className="lg:col-span-5">
            <Link
              href="/savings-rates"
              className="h-full rounded-3xl bg-white border border-slate-100 p-5 shadow-faro-card hover:border-faro-amber transition flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-faro-navy">
                    <TrendingUp className="w-4 h-4 text-faro-emerald" />
                    Guía de Ahorros (Top 5)
                  </span>
                  {bestRate && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-faro-emerald-light text-faro-emerald tabular-money">
                      Hasta {bestRate.trea.toFixed(2)}% TREA
                    </span>
                  )}
                </div>
                <p className="text-xs text-faro-slate leading-relaxed">
                  Haz crecer tu ahorro 20% con las mejores tasas de Ahorro, DPF y CTS en soles y dólares desde Supabase.
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs font-bold text-faro-cobalt">
                <span>Ver ranking Top 5 completo</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </div>

        {/* Accounts & Recent Transactions */}
        <AccountsList />
        <RecentTransactions />
      </div>
    </AppShell>
  );
}
