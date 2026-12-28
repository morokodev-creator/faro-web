"use client";

import React, { useMemo } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BalanceHero } from "@/components/dashboard/BalanceHero";
import { SavingsGoalCard } from "@/components/dashboard/SavingsGoalCard";
import { AiSummaryCard } from "@/components/dashboard/AiSummaryCard";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { useFaro } from "@/context/FaroContext";

export default function DashboardPage() {
  const { user, setQuickAddOpen, dataError } = useFaro();

  const firstName =
    user?.user_metadata?.full_name?.split(" ")[0] ||
    user?.email?.split("@")[0] ||
    "Hola";

  const currentMonthName = useMemo(() => {
    return new Intl.DateTimeFormat("es-PE", { month: "long" }).format(
      new Date()
    );
  }, []);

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

        {/* 1. Encabezado dinámico según el mes calendario */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-faro-cobalt">
              Resumen financiero {currentMonthName}
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-faro-navy tracking-tight">
              {firstName === "Hola"
                ? "¡Hola! Tu FARO está listo"
                : `¡Hola, ${firstName}!`}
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

        {/* 2. Card: Saldo total consolidado, Saldo del mes, Ingresos y Gastos del mes */}
        <BalanceHero />

        {/* 3. Card: Meta de ahorro (15%, 20%, 25%, 30%) + línea de progreso dinámica */}
        <SavingsGoalCard />

        {/* 4. Card: Resumen generado por IA */}
        <AiSummaryCard />

        {/* 5. Listado de Últimos movimientos */}
        <RecentTransactions />
      </div>
    </AppShell>
  );
}
