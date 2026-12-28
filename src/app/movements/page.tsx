"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Loader2,
  Plus,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useFaro } from "@/context/FaroContext";
import {
  cn,
  formatCurrency,
  formatShortDate,
  getCategoryVisual,
} from "@/lib/format";
import type { TransactionType } from "@/lib/types";

const MONTH_SHORT = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const MONTH_LONG = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

type TypeFilter = "all" | TransactionType;

export default function MovementsPage() {
  const {
    transactions,
    accounts,
    categories,
    deleteTransaction,
    setQuickAddOpen,
    dataLoading,
  } = useFaro();

  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYear]);
    transactions.forEach((t) => {
      const y = new Date(t.date).getFullYear();
      if (!Number.isNaN(y)) set.add(y);
    });
    return Array.from(set).sort((a, b) => b - a);
  }, [transactions, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const yearTransactions = useMemo(() => {
    return transactions.filter((t) => {
      const d = new Date(t.date);
      return !Number.isNaN(d.getTime()) && d.getFullYear() === selectedYear;
    });
  }, [transactions, selectedYear]);

  const monthlySummaries = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, index) => ({
      monthIndex: index,
      shortName: MONTH_SHORT[index],
      longName: MONTH_LONG[index],
      income: 0,
      expenses: 0,
      transfers: 0,
      balance: 0,
      savingsRate: 0,
      count: 0,
    }));

    yearTransactions.forEach((t) => {
      const m = new Date(t.date).getMonth();
      if (m < 0 || m > 11) return;
      months[m].count += 1;
      if (t.type === "income") months[m].income += t.amount;
      else if (t.type === "expense") months[m].expenses += t.amount;
      else if (t.type === "transfer") months[m].transfers += t.amount;
    });

    months.forEach((m) => {
      m.balance = m.income - m.expenses;
      m.savingsRate =
        m.income > 0 ? Math.round(((m.income - m.expenses) / m.income) * 100) : 0;
    });

    return months;
  }, [yearTransactions]);

  const annualTotals = useMemo(() => {
    const income = monthlySummaries.reduce((s, m) => s + m.income, 0);
    const expenses = monthlySummaries.reduce((s, m) => s + m.expenses, 0);
    const balance = income - expenses;
    const savingsRate =
      income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;
    return { income, expenses, balance, savingsRate };
  }, [monthlySummaries]);

  const maxChartValue = useMemo(() => {
    const peak = monthlySummaries.reduce(
      (max, m) => Math.max(max, m.income, m.expenses),
      0
    );
    return peak > 0 ? peak : 1;
  }, [monthlySummaries]);

  const activeMonthsDesc = useMemo(() => {
    return [...monthlySummaries]
      .filter((m) => m.count > 0)
      .reverse();
  }, [monthlySummaries]);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return yearTransactions.filter((t) => {
      if (selectedMonth !== null) {
        const m = new Date(t.date).getMonth();
        if (m !== selectedMonth) return false;
      }
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (q) {
        const catName =
          categories.find((c) => c.id === t.category_id)?.name || "";
        const accName =
          accounts.find((a) => a.id === t.account_id)?.name || "";
        const haystack = `${t.description} ${catName} ${accName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [yearTransactions, selectedMonth, typeFilter, search, categories, accounts]);

  const getAccountName = (id?: string | null) =>
    accounts.find((a) => a.id === id)?.name || "Cuenta";

  const getCategory = (id?: string | null) =>
    categories.find((c) => c.id === id);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    await deleteTransaction(id);
    setDeletingId(null);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header + Year Selector */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-cobalt mb-1">
              <BarChart3 className="w-3.5 h-3.5" />
              Histórico y evolución anual
            </div>
            <h1 className="text-2xl font-extrabold text-faro-navy tracking-tight">
              Mis Movimientos
            </h1>
            <p className="text-xs text-faro-slate mt-0.5">
              Visualiza tu evolución mensual a lo largo del año y filtra tu historial completo.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white border border-slate-200">
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => {
                    setSelectedYear(yr);
                    setSelectedMonth(null);
                  }}
                  className={cn(
                    "px-3.5 py-1.5 rounded-xl text-xs font-extrabold tabular-money transition",
                    selectedYear === yr
                      ? "bg-faro-navy text-white"
                      : "text-faro-slate hover:text-faro-navy"
                  )}
                >
                  {yr}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs transition"
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
              Nuevo
            </button>
          </div>
        </div>

        {/* Annual Summary KPIs */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-faro-card">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <span className="w-5 h-5 rounded-full bg-faro-emerald-light text-faro-emerald flex items-center justify-center">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
              Ingresos {selectedYear}
            </div>
            <p className="text-2xl font-extrabold text-faro-emerald tabular-money mt-2">
              {formatCurrency(annualTotals.income)}
            </p>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-faro-card">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <span className="w-5 h-5 rounded-full bg-faro-red-light text-faro-red flex items-center justify-center">
                <ArrowDownRight className="w-3.5 h-3.5" />
              </span>
              Gastos {selectedYear}
            </div>
            <p className="text-2xl font-extrabold text-faro-ink tabular-money mt-2">
              {formatCurrency(annualTotals.expenses)}
            </p>
          </div>

          <div className="bg-faro-navy text-white rounded-3xl p-5 shadow-faro-card">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Wallet className="w-4 h-4 text-faro-amber" />
                Balance anual
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-faro-amber tabular-money">
                Ahorro {annualTotals.savingsRate}%
              </span>
            </div>
            <p
              className={cn(
                "text-2xl font-extrabold tabular-money mt-2",
                annualTotals.balance >= 0 ? "text-emerald-300" : "text-red-300"
              )}
            >
              {annualTotals.balance > 0 ? "+" : ""}
              {formatCurrency(annualTotals.balance)}
            </p>
          </div>
        </section>

        {/* Annual Financial Evolution Chart (12 Months) */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-faro-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-faro-navy">
                Evolución financiera {selectedYear}
              </h2>
              <p className="text-xs text-slate-500">
                Toca cualquier mes para filtrar sus movimientos abajo
              </p>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-faro-slate">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-faro-emerald" />
                Ingresos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-faro-navy" />
                Gastos
              </span>
              {selectedMonth !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedMonth(null)}
                  className="text-faro-cobalt font-bold hover:underline"
                >
                  Ver todo el año
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="min-w-[540px] grid grid-cols-12 gap-2 items-end h-48 pt-4">
              {monthlySummaries.map((m) => {
                const incPct =
                  m.income > 0
                    ? Math.max(6, Math.round((m.income / maxChartValue) * 100))
                    : 0;
                const expPct =
                  m.expenses > 0
                    ? Math.max(6, Math.round((m.expenses / maxChartValue) * 100))
                    : 0;
                const isSelected = selectedMonth === m.monthIndex;
                const isDeficit = m.expenses > m.income && m.expenses > 0;

                return (
                  <button
                    key={m.monthIndex}
                    type="button"
                    onClick={() =>
                      setSelectedMonth(isSelected ? null : m.monthIndex)
                    }
                    title={`${m.longName}: Ingresos ${formatCurrency(
                      m.income
                    )} | Gastos ${formatCurrency(m.expenses)}`}
                    className={cn(
                      "flex flex-col items-center justify-end h-full rounded-2xl px-1 py-2 transition",
                      isSelected
                        ? "bg-faro-cream/80 ring-1 ring-faro-amber"
                        : "hover:bg-faro-bg"
                    )}
                  >
                    <div className="w-full flex items-end justify-center gap-1 flex-1">
                      <div className="w-3 sm:w-3.5 h-full flex items-end">
                        <div
                          className="w-full rounded-t-md bg-faro-emerald transition-all duration-500"
                          style={{ height: `${incPct}%` }}
                        />
                      </div>
                      <div className="w-3 sm:w-3.5 h-full flex items-end">
                        <div
                          className={cn(
                            "w-full rounded-t-md transition-all duration-500",
                            isDeficit ? "bg-faro-red" : "bg-faro-navy"
                          )}
                          style={{ height: `${expPct}%` }}
                        />
                      </div>
                    </div>

                    <span
                      className={cn(
                        "text-[11px] font-bold mt-2",
                        isSelected
                          ? "text-faro-navy"
                          : m.count > 0
                          ? "text-faro-slate"
                          : "text-slate-300"
                      )}
                    >
                      {m.shortName}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Monthly Historical Breakdown */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-faro-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-faro-navy">
                Registro histórico mensual
              </h2>
              <p className="text-xs text-slate-500">
                Resumen consolidado mes a mes de {selectedYear}
              </p>
            </div>
            <span className="text-[11px] font-bold text-slate-400 tabular-money">
              {activeMonthsDesc.length}{" "}
              {activeMonthsDesc.length === 1 ? "mes con datos" : "meses con datos"}
            </span>
          </div>

          {activeMonthsDesc.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Aún no hay movimientos registrados en {selectedYear}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeMonthsDesc.map((m) => {
                const isSelected = selectedMonth === m.monthIndex;
                return (
                  <button
                    key={m.monthIndex}
                    type="button"
                    onClick={() =>
                      setSelectedMonth(isSelected ? null : m.monthIndex)
                    }
                    className={cn(
                      "text-left p-4 rounded-2xl border transition space-y-2.5",
                      isSelected
                        ? "bg-faro-cream/70 border-faro-amber"
                        : "bg-faro-bg/70 border-slate-100 hover:border-faro-cobalt/30"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-faro-navy">
                        <Calendar className="w-3.5 h-3.5 text-faro-cobalt" />
                        {m.longName}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-faro-slate tabular-money">
                        {m.count} mov.
                      </span>
                    </div>

                    <div className="space-y-1 text-xs tabular-money">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Ingresos</span>
                        <span className="font-bold text-faro-emerald">
                          +{formatCurrency(m.income)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Gastos</span>
                        <span className="font-bold text-faro-ink">
                          -{formatCurrency(m.expenses)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-slate-200/70">
                        <span className="font-semibold text-faro-slate">
                          Balance
                        </span>
                        <span
                          className={cn(
                            "font-extrabold",
                            m.balance >= 0
                              ? "text-faro-emerald"
                              : "text-faro-red"
                          )}
                        >
                          {m.balance > 0 ? "+" : ""}
                          {formatCurrency(m.balance)}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Detailed Movements List */}
        <section className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-faro-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-faro-navy">
                Detalle de movimientos{" "}
                {selectedMonth !== null
                  ? `· ${MONTH_LONG[selectedMonth]} ${selectedYear}`
                  : `· ${selectedYear}`}
              </h2>
              <p className="text-xs text-slate-500">
                {filteredTransactions.length}{" "}
                {filteredTransactions.length === 1
                  ? "movimiento encontrado"
                  : "movimientos encontrados"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "Todos" },
                  { id: "expense", label: "Gastos" },
                  { id: "income", label: "Ingresos" },
                  { id: "transfer", label: "Transferencias" },
                ] as { id: TypeFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTypeFilter(f.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition",
                    typeFilter === f.id
                      ? "bg-faro-navy text-white"
                      : "bg-slate-100 text-faro-slate hover:bg-slate-200"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por descripción, categoría o cuenta..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
            />
          </div>

          {dataLoading && transactions.length === 0 ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando historial...
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No hay movimientos que coincidan con este filtro.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTransactions.map((tx) => {
                const cat = getCategory(tx.category_id);
                const label =
                  tx.type === "income"
                    ? "Ingreso"
                    : tx.type === "transfer"
                    ? "Transferencia"
                    : cat?.name || "Gasto";
                const vis = getCategoryVisual(label, cat?.icon);
                const isIncome = tx.type === "income";
                const isTransfer = tx.type === "transfer";

                return (
                  <div
                    key={tx.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl ${vis.bg} flex items-center justify-center text-lg shrink-0`}
                      >
                        {vis.emoji}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-faro-ink truncate">
                          {tx.description || label}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {label} · {getAccountName(tx.account_id)}
                          {isTransfer && tx.to_account_id
                            ? ` → ${getAccountName(tx.to_account_id)}`
                            : ""}{" "}
                          · {formatShortDate(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-extrabold tabular-money ${
                          isIncome
                            ? "text-faro-emerald"
                            : isTransfer
                            ? "text-faro-cobalt"
                            : "text-faro-ink"
                        }`}
                      >
                        {isIncome ? "+" : isTransfer ? "⇄ " : "-"}
                        {formatCurrency(tx.amount)}
                      </span>

                      <button
                        type="button"
                        disabled={deletingId === tx.id}
                        onClick={() => handleDelete(tx.id)}
                        aria-label="Eliminar movimiento"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-faro-red hover:bg-faro-red-light transition disabled:opacity-50"
                      >
                        {deletingId === tx.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
