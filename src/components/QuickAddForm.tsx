"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, Sparkles } from "lucide-react";
import { useFaro, type QuickAddDraft } from "@/context/FaroContext";
import { ACCOUNT_TYPE_LABELS, cn, formatCurrency, getCategoryVisual, isCreditCard } from "@/lib/format";
import type { TransactionType } from "@/lib/types";

interface QuickAddFormProps {
  initialDraft?: QuickAddDraft | null;
  onSuccess?: () => void;
}

export function QuickAddForm({ initialDraft, onSuccess }: QuickAddFormProps) {
  const { accounts, defaultAccount, categories, addTransaction } = useFaro();

  const [type, setType] = useState<TransactionType>(
    initialDraft?.type || "expense"
  );
  const [amount, setAmount] = useState<string>(
    initialDraft?.amount ? String(initialDraft.amount) : ""
  );
  const [categoryId, setCategoryId] = useState<string>(
    initialDraft?.category_id || categories[0]?.id || ""
  );
  const [accountId, setAccountId] = useState<string>(
    initialDraft?.account_id || defaultAccount?.id || accounts[0]?.id || ""
  );
  const [toAccountId, setToAccountId] = useState<string>(
    initialDraft?.to_account_id ||
      accounts.find((a) => a.id !== (defaultAccount?.id || accounts[0]?.id))?.id ||
      accounts[0]?.id ||
      ""
  );
  const [description, setDescription] = useState<string>(
    initialDraft?.description || ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (!accountId && (defaultAccount || accounts[0])) {
      setAccountId(defaultAccount?.id || accounts[0].id);
    }
    if (!toAccountId && accounts.length > 1) {
      const other = accounts.find((a) => a.id !== (accountId || defaultAccount?.id));
      if (other) setToAccountId(other.id);
    }
  }, [accounts, defaultAccount, accountId, toAccountId]);

  useEffect(() => {
    if (!categoryId && categories[0]) setCategoryId(categories[0].id);
  }, [categories, categoryId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numericAmount = parseFloat(amount.replace(",", "."));
    if (!numericAmount || numericAmount <= 0) {
      setError("Ingresa un monto mayor a 0.");
      return;
    }
    if (!accountId) {
      setError("Selecciona una cuenta.");
      return;
    }
    if (type === "transfer") {
      if (accounts.length < 2) {
        setError("Crea al menos 2 cuentas para registrar una transferencia.");
        return;
      }
      if (!toAccountId || toAccountId === accountId) {
        setError("La cuenta destino debe ser distinta a la de origen.");
        return;
      }
    }

    setSaving(true);
    const selectedCat = categories.find((c) => c.id === categoryId);
    const defaultDesc =
      type === "income"
        ? "Ingreso"
        : type === "transfer"
        ? "Transferencia entre cuentas"
        : selectedCat?.name || "Gasto";

    const res = await addTransaction({
      amount: numericAmount,
      type,
      category_id: type === "expense" ? categoryId || null : null,
      account_id: accountId,
      to_account_id: type === "transfer" ? toAccountId : null,
      description: description.trim() || defaultDesc,
    });

    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onSuccess?.();
    }, 350);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
          {error}
        </div>
      )}

      {/* 3-Way Type Toggle: Gasto / Ingreso / Transferencia */}
      <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-2xl gap-1">
        <button
          type="button"
          onClick={() => setType("expense")}
          className={cn(
            "py-2.5 rounded-xl text-xs font-bold transition",
            type === "expense"
              ? "bg-faro-navy text-white shadow-sm"
              : "text-faro-slate hover:text-faro-ink"
          )}
        >
          Gasto
        </button>
        <button
          type="button"
          onClick={() => setType("income")}
          className={cn(
            "py-2.5 rounded-xl text-xs font-bold transition",
            type === "income"
              ? "bg-faro-emerald text-white shadow-sm"
              : "text-faro-slate hover:text-faro-ink"
          )}
        >
          Ingreso
        </button>
        <button
          type="button"
          onClick={() => setType("transfer")}
          className={cn(
            "py-2.5 rounded-xl text-xs font-bold transition",
            type === "transfer"
              ? "bg-faro-cobalt text-white shadow-sm"
              : "text-faro-slate hover:text-faro-ink"
          )}
        >
          Transferencia
        </button>
      </div>

      {/* Fast Amount Input */}
      <div className="bg-faro-bg rounded-2xl p-4 border border-slate-200/80 text-center">
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
          Monto (S/)
        </label>
        <div className="flex items-center justify-center gap-1">
          <span className="text-2xl font-bold text-faro-slate">S/</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            required
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-40 bg-transparent text-4xl font-extrabold text-faro-navy tabular-money text-center focus:outline-none placeholder:text-slate-300"
          />
        </div>
        <div className="flex items-center justify-center gap-2 mt-3">
          {[15, 35, 50, 100].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setAmount(String(preset))}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-faro-slate hover:border-faro-amber hover:text-faro-navy tabular-money transition"
            >
              +{preset}
            </button>
          ))}
        </div>
      </div>

      {/* Categories from Supabase */}
      {type === "expense" && (
        <div>
          <label className="block text-xs font-semibold text-faro-slate mb-2">
            Categoría
          </label>
          <div className="grid grid-cols-3 gap-2">
            {categories.map((cat) => {
              const vis = getCategoryVisual(cat.name, cat.icon);
              const active = categoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryId(cat.id)}
                  className={cn(
                    "flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition",
                    active
                      ? "bg-faro-navy text-white border-faro-navy"
                      : "bg-white text-faro-slate border-slate-200 hover:border-faro-cobalt/40"
                  )}
                >
                  <span className="text-base mb-0.5">{vis.emoji}</span>
                  <span className="truncate max-w-full text-[11px]">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Origin Account */}
      <div>
        <label className="block text-xs font-semibold text-faro-slate mb-2">
          {type === "transfer" ? "Cuenta origen" : "Cuenta"}
        </label>
        <div className="grid grid-cols-2 gap-2">
          {accounts.map((acc) => {
            const active = accountId === acc.id;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => setAccountId(acc.id)}
                className={cn(
                  "text-left p-2.5 rounded-xl border transition",
                  active
                    ? "border-faro-cobalt bg-faro-cobalt-light/70 ring-1 ring-faro-cobalt"
                    : "border-slate-200 bg-white hover:border-slate-300"
                )}
              >
                <p className="text-xs font-bold text-faro-ink truncate">
                  {acc.name}
                  {acc.is_default ? " ★" : ""}
                </p>
                <p className="text-[11px] text-slate-500 truncate tabular-money">
                  {isCreditCard(acc.type) ? "Deuda: " : `${ACCOUNT_TYPE_LABELS[acc.type]} · `}
                  {formatCurrency(acc.balance, acc.currency)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Destination Account (Transfers) */}
      {type === "transfer" && (
        <div>
          <label className="block text-xs font-semibold text-faro-slate mb-2">
            Cuenta destino
          </label>
          <div className="grid grid-cols-2 gap-2">
            {accounts.map((acc) => {
              const active = toAccountId === acc.id;
              const disabled = acc.id === accountId;
              return (
                <button
                  key={acc.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setToAccountId(acc.id)}
                  className={cn(
                    "text-left p-2.5 rounded-xl border transition",
                    disabled && "opacity-40 cursor-not-allowed",
                    active && !disabled
                      ? "border-faro-emerald bg-faro-emerald-light ring-1 ring-faro-emerald"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  )}
                >
                  <p className="text-xs font-bold text-faro-ink truncate">{acc.name}</p>
                  <p className="text-[11px] text-slate-500 truncate tabular-money">
                    {formatCurrency(acc.balance, acc.currency)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Description */}
      <div>
        <label className="block text-xs font-semibold text-faro-slate mb-1.5">
          Descripción / Nota rápida
        </label>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={
            type === "expense"
              ? "Ej. Almuerzo con equipo, Taxi..."
              : type === "income"
              ? "Ej. Sueldo mensual, Proyecto freelance..."
              : "Ej. Recarga a Yape, Pago tarjeta..."
          }
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-faro-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="w-full py-3.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60"
      >
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Guardando en Supabase...
          </>
        ) : savedToast ? (
          <>
            <Check className="w-4 h-4" />
            ¡Registrado!
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            Registrar en 1 toque
          </>
        )}
      </button>
    </form>
  );
}
