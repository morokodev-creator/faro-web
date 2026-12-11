"use client";

import React, { useState } from "react";
import {
  Banknote,
  CreditCard,
  Landmark,
  Loader2,
  Plus,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { ACCOUNT_TYPE_LABELS, formatCurrency } from "@/lib/format";
import type { AccountType, Currency } from "@/lib/types";

const ACCOUNT_ICONS: Record<
  AccountType,
  React.ComponentType<{ className?: string }>
> = {
  cash: Banknote,
  debit: Landmark,
  wallet: Smartphone,
  credit: CreditCard,
};

export function AccountsList() {
  const { accounts, createAccount, deleteAccount, dataLoading } = useFaro();

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("debit");
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [balance, setBalance] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setSubmitting(true);

    const res = await createAccount({
      name: name.trim(),
      type,
      currency,
      balance: parseFloat(balance.replace(",", ".")) || 0,
    });

    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }

    setName("");
    setBalance("0");
    setType("debit");
    setCurrency("PEN");
    setShowModal(false);
  };

  return (
    <section className="bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-extrabold text-faro-navy">Mis Cuentas</h3>
          <p className="text-xs text-slate-500">
            Saldos sincronizados en tiempo real con Supabase
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy text-xs font-extrabold transition"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
          Nueva cuenta
        </button>
      </div>

      {dataLoading && accounts.length === 0 ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Cargando tus cuentas...
        </div>
      ) : accounts.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          Aún no tienes cuentas. Crea tu primera cuenta con el botón &ldquo;Nueva cuenta&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {accounts.map((acc) => {
            const Icon = ACCOUNT_ICONS[acc.type] || Banknote;
            const isNegative = acc.balance < 0;
            return (
              <div
                key={acc.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-faro-bg/80 border border-slate-100 hover:border-faro-cobalt/30 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 text-faro-navy flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-faro-cobalt" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-faro-ink truncate">
                      {acc.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {ACCOUNT_TYPE_LABELS[acc.type] || acc.type} · {acc.currency}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 pl-2">
                  <p
                    className={`text-sm font-extrabold tabular-money ${
                      isNegative ? "text-faro-red" : "text-faro-navy"
                    }`}
                  >
                    {formatCurrency(acc.balance, acc.currency)}
                  </p>
                  {accounts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteAccount(acc.id)}
                      aria-label={`Eliminar ${acc.name}`}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-faro-red hover:bg-faro-red-light transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Crear Nueva Cuenta */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-faro-navy-dark/60 p-0 sm:p-4">
          <div
            className="fixed inset-0"
            onClick={() => setShowModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-faro-elevated p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-base font-extrabold text-faro-navy">
                  Agregar nueva cuenta
                </h4>
                <p className="text-[11px] text-slate-500">
                  Efectivo, débito, billetera digital o tarjeta de crédito
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-faro-slate"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-xl bg-faro-red-light border border-red-200 px-3 py-2 text-xs text-faro-red font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                  Nombre de la cuenta
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Yape, BCP Débito, Visa Interbank..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                  Tipo de cuenta
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "cash", label: "Efectivo" },
                      { id: "debit", label: "Débito" },
                      { id: "wallet", label: "Billetera Digital" },
                      { id: "credit", label: "Tarjeta de Crédito" },
                    ] as { id: AccountType; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setType(opt.id)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                        type === opt.id
                          ? "bg-faro-navy text-white border-faro-navy"
                          : "bg-white text-faro-slate border-slate-200 hover:border-faro-cobalt/40"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                    Saldo inicial
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-bold text-faro-navy tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                    Moneda
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as Currency)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-semibold text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt"
                  >
                    <option value="PEN">Soles (PEN)</option>
                    <option value="USD">Dólares (USD)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Creando cuenta...
                  </>
                ) : (
                  "Guardar cuenta"
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
