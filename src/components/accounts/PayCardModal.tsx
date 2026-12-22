"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Check, Loader2, X } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency, isCreditCard } from "@/lib/format";
import type { Account } from "@/lib/types";

interface PayCardModalProps {
  creditCard: Account | null;
  onClose: () => void;
}

export function PayCardModal({ creditCard, onClose }: PayCardModalProps) {
  const { accounts, defaultAccount, payCreditCard } = useFaro();

  const availableAccounts = useMemo(
    () => accounts.filter((a) => !isCreditCard(a.type)),
    [accounts]
  );

  const [fromAccountId, setFromAccountId] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!creditCard) return;
    setError(null);
    setSuccess(false);

    // Preselect default account if it's an available-money account
    const preferred =
      defaultAccount && !isCreditCard(defaultAccount.type)
        ? defaultAccount.id
        : availableAccounts[0]?.id || "";
    setFromAccountId(preferred);
    setAmount(creditCard.balance > 0 ? String(creditCard.balance) : "");
  }, [creditCard, defaultAccount, availableAccounts]);

  if (!creditCard) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const numAmount = parseFloat(amount.replace(",", "."));
    if (!numAmount || numAmount <= 0) {
      setError("Ingresa un monto mayor a 0.");
      return;
    }
    if (!fromAccountId) {
      setError("Necesitas al menos una cuenta de Dinero Disponible para pagar la tarjeta.");
      return;
    }

    setSaving(true);
    const res = await payCreditCard({
      fromAccountId,
      creditCardId: creditCard.id,
      amount: numAmount,
    });
    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setSuccess(true);
    setTimeout(() => {
      onClose();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-faro-navy-dark/60 p-0 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-faro-elevated p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-faro-navy text-faro-amber flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-faro-navy">
                Pagar tarjeta
              </h3>
              <p className="text-[11px] text-slate-500">
                {creditCard.name} · Deuda actual{" "}
                <strong className="tabular-money">
                  {formatCurrency(creditCard.balance, creditCard.currency)}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-faro-slate"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4 rounded-xl bg-faro-bg border border-slate-200/80 px-3.5 py-2.5 text-[11px] text-faro-slate leading-relaxed">
          Este pago se registra como <strong>transferencia</strong> (no como gasto) para no duplicar tus gastos del mes.
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-faro-slate mb-2">
              Pagar desde (Dinero Disponible)
            </label>
            {availableAccounts.length === 0 ? (
              <p className="text-xs text-faro-red">
                No tienes cuentas de Dinero Disponible registradas.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto">
                {availableAccounts.map((acc) => {
                  const active = fromAccountId === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => setFromAccountId(acc.id)}
                      className={cn(
                        "flex items-center justify-between p-3 rounded-xl border text-left transition",
                        active
                          ? "border-faro-cobalt bg-faro-cobalt-light/70 ring-1 ring-faro-cobalt"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-faro-ink truncate">
                          {acc.name}
                          {acc.is_default ? " ★" : ""}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {acc.currency}
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-faro-navy tabular-money shrink-0">
                        {formatCurrency(acc.balance, acc.currency)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-faro-slate mb-1.5">
              Monto a pagar ({creditCard.currency})
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-faro-bg/50 text-lg font-extrabold text-faro-navy tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
            />
            {creditCard.balance > 0 && (
              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setAmount(String(creditCard.balance))}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-faro-cream text-[11px] font-bold text-faro-navy tabular-money transition"
                >
                  Pago total ({formatCurrency(creditCard.balance, creditCard.currency)})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAmount(String(Number((creditCard.balance / 2).toFixed(2))))
                  }
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-faro-cream text-[11px] font-bold text-faro-slate transition"
                >
                  50%
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || availableAccounts.length === 0}
            className="w-full py-3.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Registrando pago...
              </>
            ) : success ? (
              <>
                <Check className="w-4 h-4" />
                ¡Pago registrado!
              </>
            ) : (
              "Confirmar pago de tarjeta"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
