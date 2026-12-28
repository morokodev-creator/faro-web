"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  Banknote,
  Calendar,
  CreditCard,
  Edit3,
  Landmark,
  Loader2,
  Plus,
  Smartphone,
  Star,
  Trash2,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { AccountFormModal } from "@/components/accounts/AccountFormModal";
import { PayCardModal } from "@/components/accounts/PayCardModal";
import { useFaro } from "@/context/FaroContext";
import {
  ACCOUNT_TYPE_LABELS,
  cn,
  formatCurrency,
  isCreditCard,
  LINKED_METHOD_LABELS,
} from "@/lib/format";
import type { Account, AccountType } from "@/lib/types";

const TYPE_ICONS: Record<
  AccountType,
  React.ComponentType<{ className?: string }>
> = {
  cash: Banknote,
  debit: Landmark,
  independent_wallet: Smartphone,
  credit_card: CreditCard,
};

export default function AccountsPage() {
  const {
    accounts,
    availableBalance,
    totalCreditDebt,
    totalCreditLimit,
    dataLoading,
    dataError,
    setDefaultAccount,
    deleteAccount,
  } = useFaro();

  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"account" | "credit_card">("account");
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [payingCard, setPayingCard] = useState<Account | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const availableAccounts = useMemo(
    () => accounts.filter((a) => !isCreditCard(a.type)),
    [accounts]
  );

  const creditCards = useMemo(
    () => accounts.filter((a) => isCreditCard(a.type)),
    [accounts]
  );

  const totalUsageRatio =
    totalCreditLimit > 0 ? totalCreditDebt / totalCreditLimit : 0;
  const isDebtCritical = totalUsageRatio > 0.8;

  const openCreateAccount = () => {
    setEditingAccount(null);
    setFormMode("account");
    setFormOpen(true);
  };

  const openCreateCard = () => {
    setEditingAccount(null);
    setFormMode("credit_card");
    setFormOpen(true);
  };

  const openEdit = (acc: Account) => {
    setEditingAccount(acc);
    setFormMode(isCreditCard(acc.type) ? "credit_card" : "account");
    setFormOpen(true);
  };

  const handleSetDefault = async (id: string) => {
    setBusyId(id);
    await setDefaultAccount(id);
    setBusyId(null);
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    await deleteAccount(id);
    setBusyId(null);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {dataError && (
          <div className="rounded-2xl bg-faro-red-light border border-red-200 p-4 flex items-start gap-2.5 text-xs text-faro-red">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Error al sincronizar con Supabase</p>
              <p className="mt-0.5">{dataError}</p>
            </div>
          </div>
        )}

        {/* A) Encabezado y Resumen Dual */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-cobalt mb-1">
                <Wallet className="w-3.5 h-3.5" />
                Activos propios y líneas de crédito
              </div>
              <h1 className="text-2xl font-extrabold text-faro-navy tracking-tight">
                Mis Cuentas
              </h1>
            </div>

            <button
              type="button"
              onClick={openCreateAccount}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs sm:text-sm transition active:scale-[0.99]"
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
              Nueva cuenta
            </button>
          </div>

          {/* Dual Summary Cards: NEVER mix own money with debt */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-faro-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">
                  Dinero disponible
                </p>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-faro-emerald-light text-faro-emerald">
                  {availableAccounts.length}{" "}
                  {availableAccounts.length === 1 ? "cuenta" : "cuentas"}
                </span>
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-faro-ink tabular-money mt-2">
                {formatCurrency(availableBalance)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Efectivo + cuentas bancarias + billeteras independientes
              </p>
            </div>

            <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-faro-card">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500">
                  Deuda en tarjetas
                </p>
                <span
                  className={cn(
                    "text-[10px] font-bold px-2 py-0.5 rounded-full tabular-money",
                    isDebtCritical
                      ? "bg-faro-red-light text-faro-red"
                      : "bg-slate-100 text-faro-slate"
                  )}
                >
                  {totalCreditLimit > 0
                    ? `${Math.round(totalUsageRatio * 100)}% de línea`
                    : `${creditCards.length} ${
                        creditCards.length === 1 ? "tarjeta" : "tarjetas"
                      }`}
                </span>
              </div>
              <p
                className={cn(
                  "text-2xl sm:text-3xl font-extrabold tabular-money mt-2",
                  isDebtCritical ? "text-faro-red" : "text-faro-slate"
                )}
              >
                {formatCurrency(totalCreditDebt)}
              </p>
              <p className="text-[11px] text-slate-500 mt-1 tabular-money">
                {totalCreditLimit > 0
                  ? `Línea disponible total: ${formatCurrency(
                      Math.max(0, totalCreditLimit - totalCreditDebt)
                    )}`
                  : "Agrega una tarjeta de crédito para monitorear tu línea"}
              </p>
            </div>
          </div>
        </section>

        {/* B) Subdivisión 1: Dinero Disponible */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-faro-navy">
                Dinero Disponible
              </h2>
              <p className="text-xs text-slate-500">
                Efectivo, cuentas bancarias y billeteras con saldo propio
              </p>
            </div>
          </div>

          {dataLoading && accounts.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando tus cuentas...
            </div>
          ) : availableAccounts.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 border border-slate-100 text-center space-y-2">
              <p className="text-xs text-slate-500">
                Aún no tienes cuentas de dinero disponible.
              </p>
              <button
                type="button"
                onClick={openCreateAccount}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-faro-amber text-faro-navy text-xs font-extrabold"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar primera cuenta
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {availableAccounts.map((acc) => {
                const Icon = TYPE_ICONS[acc.type] || Banknote;
                const isBusy = busyId === acc.id;
                return (
                  <div
                    key={acc.id}
                    className="bg-white rounded-3xl p-5 border border-slate-100 shadow-faro-card flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-faro-bg border border-slate-200/70 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5 text-faro-cobalt" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm font-extrabold text-faro-ink truncate">
                              {acc.name}
                            </h3>
                            {acc.is_default && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-faro-cream text-faro-navy text-[10px] font-extrabold">
                                <Star className="w-3 h-3 fill-faro-amber text-faro-amber-dark" />
                                Principal
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {ACCOUNT_TYPE_LABELS[acc.type]} · {acc.currency}
                          </p>

                          {/* Medios de pago vinculados */}
                          {acc.linked_methods.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              {acc.linked_methods.map((method) => (
                                <span
                                  key={method}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 text-faro-slate text-[10px] font-semibold"
                                >
                                  {LINKED_METHOD_LABELS[method]}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <p
                        className={cn(
                          "text-lg font-extrabold tabular-money shrink-0",
                          acc.balance < 0 ? "text-faro-red" : "text-faro-ink"
                        )}
                      >
                        {formatCurrency(acc.balance, acc.currency)}
                      </p>
                    </div>

                    {/* Quick Actions */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      {!acc.is_default ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetDefault(acc.id)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-faro-cobalt hover:underline disabled:opacity-50"
                        >
                          <Star className="w-3.5 h-3.5" />
                          Marcar como principal
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-400">
                          Cuenta por defecto
                        </span>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(acc)}
                          className="p-2 rounded-xl text-slate-400 hover:text-faro-cobalt hover:bg-faro-cobalt-light transition"
                          aria-label={`Editar ${acc.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {accounts.length > 1 && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(acc.id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-faro-red hover:bg-faro-red-light transition disabled:opacity-50"
                            aria-label={`Eliminar ${acc.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* C) Subdivisión 2: Tarjetas de Crédito (Dinero prestado) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-faro-navy">
                Tarjetas de Crédito
              </h2>
              <p className="text-xs text-slate-500">
                Dinero prestado · Controla tu deuda actual, línea disponible y fechas de pago
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateCard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-faro-navy hover:bg-faro-navy-light text-white text-xs font-bold transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Nueva tarjeta
            </button>
          </div>

          {creditCards.length === 0 ? (
            <div className="rounded-3xl bg-faro-navy/5 border border-dashed border-faro-navy/20 p-7 text-center space-y-2">
              <CreditCard className="w-6 h-6 text-faro-navy/60 mx-auto" />
              <p className="text-xs font-semibold text-faro-slate">
                Aún no registraste tarjetas de crédito.
              </p>
              <button
                type="button"
                onClick={openCreateCard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-faro-navy text-white text-xs font-bold hover:bg-faro-navy-light transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar tarjeta de crédito
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {creditCards.map((card) => {
                const limit = card.credit_limit || 0;
                const debt = Math.max(0, card.balance);
                const availableCredit = Math.max(0, limit - debt);
                const pct = limit > 0 ? Math.round((debt / limit) * 100) : 0;
                const clampedPct = Math.min(100, pct);

                const barColor =
                  pct > 80
                    ? "bg-faro-red"
                    : pct >= 60
                    ? "bg-faro-amber"
                    : "bg-faro-emerald";

                const isBusy = busyId === card.id;

                return (
                  <div
                    key={card.id}
                    className="rounded-3xl bg-faro-navy text-white p-5 sm:p-6 shadow-faro-elevated flex flex-col justify-between gap-4"
                  >
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <CreditCard className="w-4 h-4 text-faro-amber shrink-0" />
                          <h3 className="text-base font-extrabold truncate">
                            {card.name}
                          </h3>
                          {card.is_default && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-faro-cream text-faro-navy text-[10px] font-extrabold">
                              <Star className="w-3 h-3 fill-faro-amber text-faro-amber-dark" />
                              Principal
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 mt-0.5">
                          Tarjeta de Crédito · {card.currency}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEdit(card)}
                          className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
                          aria-label={`Editar ${card.name}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {accounts.length > 1 && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDelete(card.id)}
                            className="p-2 rounded-xl text-slate-300 hover:text-red-300 hover:bg-white/10 transition disabled:opacity-50"
                            aria-label={`Eliminar ${card.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Debt & Progress */}
                    <div className="space-y-2.5">
                      <div className="flex items-end justify-between gap-2">
                        <div>
                          <p className="text-[11px] text-slate-300">
                            Deuda actual
                          </p>
                          <p className="text-2xl font-extrabold tabular-money">
                            {formatCurrency(debt, card.currency)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] text-slate-300">
                            Línea disponible
                          </p>
                          <p className="text-sm font-bold text-emerald-300 tabular-money">
                            {formatCurrency(availableCredit, card.currency)}
                          </p>
                        </div>
                      </div>

                      <div>
                        <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              barColor
                            )}
                            style={{ width: `${clampedPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 mt-1.5 tabular-money">
                          <span>{pct}% utilizada</span>
                          <span>
                            Línea total: {formatCurrency(limit, card.currency)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Dates & Actions */}
                    <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 text-[11px] text-slate-300 tabular-money">
                        {card.billing_cycle_day && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-faro-amber" />
                            Cierre: día {card.billing_cycle_day}
                          </span>
                        )}
                        {card.payment_due_day && (
                          <span>Pago: día {card.payment_due_day}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={() => setPayingCard(card)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy text-xs font-extrabold transition"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          Pagar tarjeta
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <AccountFormModal
        open={formOpen}
        mode={formMode}
        editingAccount={editingAccount}
        onClose={() => {
          setFormOpen(false);
          setEditingAccount(null);
        }}
      />

      <PayCardModal
        creditCard={payingCard}
        onClose={() => setPayingCard(null)}
      />
    </AppShell>
  );
}
