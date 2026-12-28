"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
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
  const lastSignatureRef = useRef<string>("");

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

  const metricsSignature = useMemo(
    () =>
      JSON.stringify({
        monthlyIncome,
        monthlyExpenses,
        freeToSpend,
        expenseRatio,
        savingsGoalPercent,
        topCategory,
      }),
    [
      monthlyIncome,
      monthlyExpenses,
      freeToSpend,
      expenseRatio,
      savingsGoalPercent,
      topCategory,
    ]
  );

  // Auto-update summary whenever financial metrics change
  useEffect(() => {
    if (dataLoading) return;
    if (lastSignatureRef.current === metricsSignature && summary) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/ai/summary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: metricsSignature,
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { summary: string };
          setSummary(data.summary);
          lastSignatureRef.current = metricsSignature;
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setSummary(
            "Registra tus ingresos y gastos de este mes para ver tu diagnóstico financiero actualizado automáticamente."
          );
        }
      } finally {
        setLoading(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [dataLoading, metricsSignature, summary]);

  return (
    <section className="rounded-3xl bg-gradient-to-br from-faro-navy to-faro-navy-light text-white p-5 shadow-faro-card relative overflow-hidden">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="w-7 h-7 rounded-xl bg-faro-amber/20 text-faro-amber flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </span>
        <div>
          <h3 className="text-sm font-extrabold">Resumen</h3>
          <p className="text-[11px] text-slate-300">
            Análisis automático de cómo vas este mes
          </p>
        </div>
      </div>

      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
        {loading && !summary
          ? "Analizando tu ritmo financiero del mes..."
          : summary}
      </p>
    </section>
  );
}
