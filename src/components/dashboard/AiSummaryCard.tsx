"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Sparkles } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { isCurrentMonth } from "@/lib/format";

export function AiSummaryCard() {
  const {
    transactions,
    categories,
    monthlyIncome,
    monthlyExpenses,
    freeToSpend,
    expenseRatio,
    savingsGoalPercent,
    dataLoading,
  } = useFaro();

  const [summary, setSummary] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  const topCategory = useMemo(() => {
    const totals: Record<string, number> = {};
    transactions
      .filter((t) => t.type === "expense" && isCurrentMonth(t.date) && t.category_id)
      .forEach((t) => {
        const cid = t.category_id as string;
        totals[cid] = (totals[cid] || 0) + t.amount;
      });
    const entries = Object.entries(totals);
    if (!entries.length) return undefined;
    entries.sort((a, b) => b[1] - a[1]);
    const catName =
      categories.find((c) => c.id === entries[0][0])?.name || "Otros";
    return {
      label: catName,
      amount: entries[0][1],
    };
  }, [transactions, categories]);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlyIncome,
          monthlyExpenses,
          freeToSpend,
          expenseRatio,
          savingsGoalPercent,
          topCategory,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { summary: string };
        setSummary(data.summary);
      }
    } catch {
      setSummary(
        "Registra tus ingresos y gastos de este mes para recibir un diagnóstico personalizado de FARO IA."
      );
    } finally {
      setLoading(false);
    }
  }, [
    monthlyIncome,
    monthlyExpenses,
    freeToSpend,
    expenseRatio,
    savingsGoalPercent,
    topCategory,
  ]);

  useEffect(() => {
    if (!dataLoading && !summary) {
      fetchSummary();
    }
  }, [dataLoading, summary, fetchSummary]);

  return (
    <section className="rounded-3xl bg-gradient-to-br from-faro-navy to-faro-navy-light text-white p-5 shadow-faro-card relative overflow-hidden">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-faro-amber/20 text-faro-amber flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold">Resumen Humano con IA</h3>
            <p className="text-[11px] text-slate-300">
              Análisis real de tus movimientos del mes
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchSummary}
          disabled={loading}
          title="Actualizar análisis"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Actualizar
        </button>
      </div>

      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
        {loading && !summary
          ? "Analizando tu ritmo financiero del mes..."
          : summary}
      </p>
    </section>
  );
}
