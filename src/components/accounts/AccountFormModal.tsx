"use client";

import React, { useEffect, useState } from "react";
import {
  Banknote,
  Check,
  Landmark,
  Loader2,
  Smartphone,
  Star,
  X,
} from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn, isCreditCard } from "@/lib/format";
import type { Account, AccountType, Currency, LinkedMethod } from "@/lib/types";

interface AccountFormModalProps {
  open: boolean;
  mode?: "account" | "credit_card";
  editingAccount?: Account | null;
  onClose: () => void;
}

const ACCOUNT_TYPE_OPTIONS: {
  id: Exclude<AccountType, "credit_card">;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "cash",
    label: "Efectivo",
    desc: "Billetes y monedas",
    icon: Banknote,
  },
  {
    id: "debit",
    label: "Cuenta Bancaria",
    desc: "Débito, Yape o Plin vinculado",
    icon: Landmark,
  },
  {
    id: "independent_wallet",
    label: "Billetera independiente",
    desc: "Yape DNI, Prex, Agora, PayPal",
    icon: Smartphone,
  },
];

const LINKED_METHOD_OPTIONS: { id: LinkedMethod; label: string }[] = [
  { id: "debit", label: "Tarjeta de Débito" },
  { id: "yape", label: "Yape" },
  { id: "plin", label: "Plin" },
];

export function AccountFormModal({
  open,
  mode = "account",
  editingAccount,
  onClose,
}: AccountFormModalProps) {
  const { createAccount, updateAccount } = useFaro();

  const isCardMode =
    mode === "credit_card" ||
    (editingAccount ? isCreditCard(editingAccount.type) : false);

  const [type, setType] = useState<AccountType>(
    isCardMode ? "credit_card" : "debit"
  );
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState<Currency>("PEN");
  const [balance, setBalance] = useState("0");
  const [linkedMethods, setLinkedMethods] = useState<LinkedMethod[]>([]);
  const [creditLimit, setCreditLimit] = useState("5000");
  const [billingCycleDay, setBillingCycleDay] = useState("15");
  const [paymentDueDay, setPaymentDueDay] = useState("5");
  const [isDefault, setIsDefault] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);

    if (editingAccount) {
      const cardEdit = isCreditCard(editingAccount.type);
      setType(cardEdit ? "credit_card" : editingAccount.type);
      setName(editingAccount.name);
      setCurrency(editingAccount.currency);
      setBalance(String(editingAccount.balance ?? 0));
      setLinkedMethods(editingAccount.linked_methods || []);
      setCreditLimit(
        editingAccount.credit_limit != null
          ? String(editingAccount.credit_limit)
          : "5000"
      );
      setBillingCycleDay(
        editingAccount.billing_cycle_day != null
          ? String(editingAccount.billing_cycle_day)
          : "15"
      );
      setPaymentDueDay(
        editingAccount.payment_due_day != null
          ? String(editingAccount.payment_due_day)
          : "5"
      );
      setIsDefault(cardEdit ? false : Boolean(editingAccount.is_default));
    } else {
      setType(mode === "credit_card" ? "credit_card" : "debit");
      setName("");
      setCurrency("PEN");
      setBalance("0");
      setLinkedMethods([]);
      setCreditLimit("5000");
      setBillingCycleDay("15");
      setPaymentDueDay("5");
      setIsDefault(false);
    }
  }, [open, editingAccount, mode]);

  if (!open) return null;

  const toggleLinkedMethod = (method: LinkedMethod) => {
    setLinkedMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(
        isCardMode
          ? "Ingresa un nombre para la tarjeta."
          : "Ingresa un nombre para la cuenta."
      );
      return;
    }

    const effectiveType: AccountType = isCardMode ? "credit_card" : type;
    const numBalance = parseFloat(balance.replace(",", ".")) || 0;
    const numLimit = isCardMode
      ? parseFloat(creditLimit.replace(",", ".")) || 0
      : null;

    if (isCardMode && (!numLimit || numLimit <= 0)) {
      setError("Ingresa una línea de crédito mayor a 0.");
      return;
    }

    const cycleDay =
      isCardMode && billingCycleDay
        ? Math.min(31, Math.max(1, parseInt(billingCycleDay, 10) || 1))
        : null;
    const dueDay =
      isCardMode && paymentDueDay
        ? Math.min(31, Math.max(1, parseInt(paymentDueDay, 10) || 1))
        : null;

    setSaving(true);
    setError(null);

    const payload = {
      name: name.trim(),
      type: effectiveType,
      currency,
      balance: numBalance,
      is_default: isCardMode ? false : isDefault,
      linked_methods: effectiveType === "debit" ? linkedMethods : [],
      credit_limit: numLimit,
      billing_cycle_day: cycleDay,
      payment_due_day: dueDay,
    };

    const res = editingAccount
      ? await updateAccount(editingAccount.id, payload)
      : await createAccount(payload);

    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    onClose();
  };

  const modalTitle = isCardMode
    ? editingAccount
      ? "Editar tarjeta"
      : "Nueva tarjeta"
    : editingAccount
    ? "Editar cuenta"
    : "Nueva cuenta";

  const modalSubtitle = isCardMode
    ? "Registra tu línea de crédito, deuda actual y fechas de facturación"
    : "Efectivo, cuenta bancaria o billetera con saldo propio";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-faro-navy-dark/60 p-0 sm:p-4">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-faro-elevated p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-base font-extrabold text-faro-navy">
              {modalTitle}
            </h2>
            <p className="text-[11px] text-slate-500">{modalSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-faro-slate transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Account Type Selector: ONLY shown for regular accounts (never for credit cards) */}
          {!isCardMode && (
            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-2">
                Tipo de cuenta
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ACCOUNT_TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = type === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setType(opt.id)}
                      className={cn(
                        "text-left p-3 rounded-2xl border transition flex items-start gap-2.5",
                        active
                          ? "bg-faro-navy text-white border-faro-navy"
                          : "bg-white text-faro-ink border-slate-200 hover:border-faro-cobalt/40"
                      )}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4 mt-0.5 shrink-0",
                          active ? "text-faro-amber" : "text-faro-cobalt"
                        )}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-tight">
                          {opt.label}
                        </p>
                        <p
                          className={cn(
                            "text-[10px] mt-0.5 leading-snug",
                            active ? "text-slate-300" : "text-slate-500"
                          )}
                        >
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!isCardMode && type === "independent_wallet" && (
            <div className="rounded-xl bg-faro-cobalt-light/70 border border-blue-100 px-3.5 py-2.5 text-[11px] text-faro-navy leading-relaxed">
              Usa esta opción solo para billeteras con saldo propio que <strong>no</strong> descuentan de una cuenta bancaria (ej. Yape con DNI, Prex, Agora, PayPal).
            </div>
          )}

          {/* Name & Currency */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                {isCardMode ? "Nombre de la tarjeta" : "Nombre de la cuenta"}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  isCardMode
                    ? "Ej. Visa Signature BCP..."
                    : type === "debit"
                    ? "Ej. BCP Soles, Interbank..."
                    : type === "independent_wallet"
                    ? "Ej. Yape DNI, Prex, PayPal..."
                    : "Ej. Efectivo billetera"
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                Moneda
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-semibold text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
              >
                <option value="PEN">PEN (S/)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
          </div>

          {/* Bank Account: Linked Methods */}
          {!isCardMode && type === "debit" && (
            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                Medios de pago vinculados (opcional)
              </label>
              <p className="text-[11px] text-slate-500 mb-2">
                Si pagas con Yape, Plin o Débito desde esta cuenta, Faro la detectará automáticamente.
              </p>
              <div className="flex flex-wrap gap-2">
                {LINKED_METHOD_OPTIONS.map((m) => {
                  const selected = linkedMethods.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleLinkedMethod(m.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition",
                        selected
                          ? "bg-faro-cobalt text-white border-faro-cobalt"
                          : "bg-white text-faro-slate border-slate-200 hover:border-faro-cobalt/50"
                      )}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                      {m.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Balance / Credit Limit */}
          {isCardMode ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                    Línea de crédito total
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-bold text-faro-navy tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                    Deuda actual (hoy)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-bold text-faro-ink tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                    Día de cierre (1-31)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={billingCycleDay}
                    onChange={(e) => setBillingCycleDay(e.target.value)}
                    placeholder="Ej. 15"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-semibold text-faro-ink tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                    Día límite de pago (1-31)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={paymentDueDay}
                    onChange={(e) => setPaymentDueDay(e.target.value)}
                    placeholder="Ej. 5"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-semibold text-faro-ink tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                  />
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                Saldo actual
              </label>
              <input
                type="number"
                step="0.01"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm font-bold text-faro-navy tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
              />
            </div>
          )}

          {/* Default Account Toggle: ONLY shown for regular accounts (never for credit cards) */}
          {!isCardMode && (
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-faro-cream/70 border border-amber-200/80 cursor-pointer select-none">
              <div className="flex items-center gap-2.5">
                <Star
                  className={cn(
                    "w-4 h-4 shrink-0",
                    isDefault
                      ? "text-faro-amber-dark fill-faro-amber"
                      : "text-faro-slate"
                  )}
                />
                <div>
                  <p className="text-xs font-bold text-faro-navy">
                    Usar como cuenta principal por defecto
                  </p>
                  <p className="text-[11px] text-faro-slate">
                    Se preselecciona en el registro rápido y en la IA
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded border-amber-400 accent-faro-navy"
              />
            </label>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Guardando en Supabase...
              </>
            ) : editingAccount ? (
              "Guardar cambios"
            ) : isCardMode ? (
              "Crear tarjeta"
            ) : (
              "Crear cuenta"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
