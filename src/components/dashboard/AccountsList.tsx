"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CreditCard,
  Landmark,
  Loader2,
  Plus,
  Smartphone,
  Star,
} from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { AccountFormModal } from "@/components/accounts/AccountFormModal";
import {
  ACCOUNT_TYPE_LABELS,
  cn,
  formatCurrency,
  isCreditCard,
  LINKED_METHOD_LABELS,
} from "@/lib/format";
import type { AccountType } from "@/lib/types";

const ACCOUNT_ICONS: Record<
  AccountType,
  React.ComponentType<{ className?: string }>
> = {
  cash: Banknote,
  debit: Landmark,
  independent_wallet: Smartphone,
  credit_card: CreditCard,
};

export function AccountsList() {
  const { accounts, dataLoading } = useFaro();
  const [showModal, setShowModal] = useState(false);

  return (
    <section className="bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-extrabold text-faro-navy">Mis Cuentas</h3>
          <p className="text-xs text-slate-500">
            Dinero disponible y tarjetas sincronizados con Supabase
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/accounts"
            className="inline-flex items-center gap-1 text-xs font-bold text-faro-cobalt hover:underline px-2 py-1.5"
          >
            Ver todas
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy text-xs font-extrabold transition"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.75]" />
            Nueva cuenta
          </button>
        </div>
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
            const isCard = isCreditCard(acc.type);
            return (
              <Link
                key={acc.id}
                href="/accounts"
                className={cn(
                  "flex items-center justify-between p-3.5 rounded-2xl border transition",
                  isCard
                    ? "bg-faro-navy text-white border-faro-navy"
                    : "bg-faro-bg/80 border-slate-100 hover:border-faro-cobalt/30"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                      isCard
                        ? "bg-white/10 text-faro-amber"
                        : "bg-white border border-slate-200/80 text-faro-cobalt"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={cn(
                          "text-xs font-bold truncate",
                          isCard ? "text-white" : "text-faro-ink"
                        )}
                      >
                        {acc.name}
                      </p>
                      {acc.is_default && (
                        <Star className="w-3 h-3 fill-faro-amber text-faro-amber shrink-0" />
                      )}
                    </div>
                    <p
                      className={cn(
                        "text-[11px] truncate",
                        isCard ? "text-slate-300" : "text-slate-500"
                      )}
                    >
                      {ACCOUNT_TYPE_LABELS[acc.type]} · {acc.currency}
                    </p>
                    {acc.linked_methods.length > 0 && (
                      <p className="text-[10px] text-faro-cobalt font-semibold truncate mt-0.5">
                        {acc.linked_methods
                          .map((m) => LINKED_METHOD_LABELS[m])
                          .join(" • ")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 pl-2">
                  {isCard && (
                    <p className="text-[10px] text-slate-300 leading-none mb-0.5">
                      Deuda
                    </p>
                  )}
                  <p
                    className={cn(
                      "text-sm font-extrabold tabular-money",
                      isCard
                        ? "text-white"
                        : acc.balance < 0
                        ? "text-faro-red"
                        : "text-faro-navy"
                    )}
                  >
                    {formatCurrency(acc.balance, acc.currency)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <AccountFormModal open={showModal} onClose={() => setShowModal(false)} />
    </section>
  );
}
