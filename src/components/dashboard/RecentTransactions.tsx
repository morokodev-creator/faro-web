"use client";

import React, { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { formatCurrency, formatShortDate, getCategoryVisual } from "@/lib/format";

export function RecentTransactions() {
  const { transactions, accounts, categories, deleteTransaction, dataLoading } =
    useFaro();
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
    <section className="bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-extrabold text-faro-navy">
            Últimos Movimientos
          </h3>
          <p className="text-xs text-slate-500">
            Eliminar un movimiento revierte automáticamente el saldo de tu cuenta
          </p>
        </div>
        <span className="text-[11px] font-bold text-faro-slate tabular-money">
          {transactions.length} registros
        </span>
      </div>

      {dataLoading && transactions.length === 0 ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Cargando movimientos...
        </div>
      ) : transactions.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-400">
          Aún no tienes movimientos registrados. Toca el botón &ldquo;+&rdquo; o usa la entrada con IA para registrar el primero.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {transactions.slice(0, 12).map((tx) => {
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
  );
}
