"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";
import {
  ensureUserInitialized,
  SEED_SAVINGS_PRODUCTS,
} from "@/lib/supabase-onboarding";
import {
  isCreditCard,
  isCurrentMonth,
  normalizeAccountType,
} from "@/lib/format";
import { isAdminUser } from "@/lib/admin";
import type {
  Account,
  AccountType,
  Category,
  Currency,
  LinkedMethod,
  SavingsProduct,
  Transaction,
  TransactionType,
} from "@/lib/types";

export interface QuickAddDraft {
  amount?: number;
  type?: TransactionType;
  category_id?: string | null;
  account_id?: string;
  to_account_id?: string | null;
  description?: string;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  balance: number;
  currency: Currency;
  is_default?: boolean;
  linked_methods?: LinkedMethod[];
  credit_limit?: number | null;
  billing_cycle_day?: number | null;
  payment_due_day?: number | null;
}

interface FaroContextValue {
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  accounts: Account[];
  defaultAccount: Account | null;
  categories: Category[];
  transactions: Transaction[];
  savingsProducts: SavingsProduct[];
  savingsGoalPercent: number;
  setSavingsGoalPercent: (percent: number) => void;
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  quickAddDraft: QuickAddDraft | null;
  setQuickAddDraft: (draft: QuickAddDraft | null) => void;
  totalBalance: number;
  availableBalance: number;
  totalCreditDebt: number;
  totalCreditLimit: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsGoalAmount: number;
  freeToSpend: number;
  expenseRatio: number;
  refreshData: () => Promise<void>;
  createAccount: (input: AccountInput) => Promise<{ error?: string }>;
  updateAccount: (id: string, input: AccountInput) => Promise<{ error?: string }>;
  setDefaultAccount: (id: string) => Promise<{ error?: string }>;
  deleteAccount: (id: string) => Promise<{ error?: string }>;
  payCreditCard: (input: {
    fromAccountId: string;
    creditCardId: string;
    amount: number;
    description?: string;
  }) => Promise<{ error?: string }>;
  addTransaction: (input: {
    amount: number;
    type: TransactionType;
    category_id?: string | null;
    account_id: string;
    to_account_id?: string | null;
    description: string;
    date?: string;
  }) => Promise<{ error?: string }>;
  deleteTransaction: (id: string) => Promise<{ error?: string }>;
  updateCategoryLimit: (categoryId: string, monthlyLimit: number) => Promise<{ error?: string }>;
  createCategory: (input: {
    name: string;
    monthly_limit: number;
    icon?: string;
  }) => Promise<{ error?: string }>;
  createSavingsProduct: (input: Omit<SavingsProduct, "id">) => Promise<{ error?: string }>;
  updateSavingsProduct: (id: string, input: Omit<SavingsProduct, "id">) => Promise<{ error?: string }>;
  deleteSavingsProduct: (id: string) => Promise<{ error?: string }>;
  seedSavingsProducts: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const FaroContext = createContext<FaroContextValue | undefined>(undefined);

function mapAccountRow(a: Record<string, unknown>): Account {
  const rawMethods = Array.isArray(a.linked_methods)
    ? (a.linked_methods.filter((m): m is LinkedMethod =>
        ["debit", "yape", "plin"].includes(String(m))
      ) as LinkedMethod[])
    : [];

  return {
    id: String(a.id),
    user_id: a.user_id ? String(a.user_id) : undefined,
    name: String(a.name || "Cuenta"),
    type: normalizeAccountType(a.type ? String(a.type) : "cash"),
    balance: Number(a.balance ?? 0),
    currency: ((a.currency as Currency) || "PEN") as Currency,
    is_default: Boolean(a.is_default),
    linked_methods: rawMethods,
    credit_limit:
      a.credit_limit !== null && a.credit_limit !== undefined
        ? Number(a.credit_limit)
        : null,
    billing_cycle_day:
      a.billing_cycle_day !== null && a.billing_cycle_day !== undefined
        ? Number(a.billing_cycle_day)
        : null,
    payment_due_day:
      a.payment_due_day !== null && a.payment_due_day !== undefined
        ? Number(a.payment_due_day)
        : null,
    created_at: a.created_at ? String(a.created_at) : undefined,
  };
}

function formatMinAmountDisplay(raw: unknown, currency: Currency): string | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isNaN(num)) {
    if (num <= 0) return "Sin mínimo";
    const sym = currency === "USD" ? "$" : "S/";
    return `Desde ${sym} ${num.toLocaleString("es-PE")}`;
  }
  return String(raw);
}

function parseMinAmountNumeric(raw?: string | null): number {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return Number.isNaN(num) ? 0 : num;
}

function getFallbackValueForColumn(
  col: string,
  input: {
    entity: string;
    product_name: string;
    product_type: string;
    currency: Currency;
    trea: number;
    min_amount: number;
    badge: string | null;
    fsd_covered: boolean;
  }
): unknown {
  const c = col.toLowerCase();
  if (/(trea|rate|tea|apy|percent|yield|interest|tasa)/.test(c)) {
    return input.trea;
  }
  if (/(min_amount|min_deposit|minimum)/.test(c)) {
    return input.min_amount;
  }
  if (/(amount|limit|max_|term|days|months|rank|order|priority|score)/.test(c)) {
    return 0;
  }
  if (/(^is_|^has_|active|covered|fsd|featured|visible|enabled)/.test(c)) {
    return true;
  }
  if (/(date|_at$|updated|created)/.test(c)) {
    return new Date().toISOString();
  }
  if (/(institution|bank|entity|provider|company)/.test(c)) {
    return input.entity;
  }
  if (/(product_type|type|category|kind)/.test(c)) {
    return input.product_type;
  }
  if (/(product_name|name|title|product)/.test(c)) {
    return input.product_name;
  }
  if (/(currency|moneda)/.test(c)) {
    return input.currency;
  }
  return input.product_name || "N/A";
}

export function FaroProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [user, setUser] = useState<User | null>(null);
  const [profileRole, setProfileRole] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savingsProducts, setSavingsProducts] = useState<SavingsProduct[]>([]);
  const [savingsGoalPercent, setSavingsGoalPercentState] = useState<number>(20);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("faro_savings_goal_percent");
      if (saved) {
        const parsed = Number(saved);
        if ([15, 20, 25, 30].includes(parsed)) {
          setSavingsGoalPercentState(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setSavingsGoalPercent = useCallback((percent: number) => {
    setSavingsGoalPercentState(percent);
    try {
      localStorage.setItem("faro_savings_goal_percent", String(percent));
    } catch {
      // ignore storage errors
    }
  }, []);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddDraft, setQuickAddDraft] = useState<QuickAddDraft | null>(null);

  const loadAllData = useCallback(
    async (activeUser: User) => {
      setDataLoading(true);
      setDataError(null);
      try {
        await ensureUserInitialized(supabase, activeUser);

        const [profRes, accRes, catRes, txRes, savRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("*")
            .eq("id", activeUser.id)
            .maybeSingle(),
          supabase.from("accounts").select("*").eq("user_id", activeUser.id),
          supabase.from("categories").select("*").eq("user_id", activeUser.id),
          supabase.from("transactions").select("*").eq("user_id", activeUser.id),
          supabase.from("savings_products").select("*"),
        ]);

        if (profRes.data) {
          setProfileRole((profRes.data as { role?: string | null }).role ?? null);
        }

        const errEntries = [
          accRes.error
            ? `[accounts] ${accRes.error.message}${
                accRes.error.hint ? ` (${accRes.error.hint})` : ""
              }`
            : null,
          catRes.error
            ? `[categories] ${catRes.error.message}${
                catRes.error.hint ? ` (${catRes.error.hint})` : ""
              }`
            : null,
          txRes.error
            ? `[transactions] ${txRes.error.message}${
                txRes.error.hint ? ` (${txRes.error.hint})` : ""
              }`
            : null,
          savRes.error
            ? `[savings_products] ${savRes.error.message}${
                savRes.error.hint ? ` (${savRes.error.hint})` : ""
              }`
            : null,
        ].filter(Boolean);

        if (errEntries.length > 0) {
          setDataError(errEntries.join(" | "));
        }

        if (accRes.data) {
          const mapped = accRes.data.map((row) =>
            mapAccountRow(row as Record<string, unknown>)
          );
          mapped.sort((a, b) => {
            if (a.is_default !== b.is_default) return a.is_default ? -1 : 1;
            return (a.created_at || "").localeCompare(b.created_at || "");
          });
          setAccounts(mapped);
        }

        if (catRes.data) {
          setCategories(
            catRes.data.map((c) => ({
              id: c.id,
              user_id: c.user_id,
              name: c.name,
              type: c.type || "expense",
              monthly_limit: Number(c.monthly_limit ?? 0),
              icon: c.icon ?? null,
              color: c.color ?? null,
              created_at: c.created_at,
            }))
          );
        }

        if (txRes.data) {
          const normalizedTxs: Transaction[] = txRes.data.map((t) => ({
            id: t.id,
            user_id: t.user_id,
            account_id: t.account_id,
            to_account_id: t.to_account_id ?? null,
            category_id: t.category_id ?? null,
            amount: Number(t.amount ?? 0),
            type: (t.type || "expense") as TransactionType,
            description: t.description ?? t.note ?? "",
            date:
              t.date ??
              t.transaction_date ??
              t.created_at ??
              new Date().toISOString(),
            created_at: t.created_at,
          }));
          normalizedTxs.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          setTransactions(normalizedTxs);
        }

        if (savRes.data) {
          const normalizedSav: SavingsProduct[] = savRes.data.map((s) => {
            const cur = (s.currency || "PEN") as Currency;
            const rawType = String(s.product_type ?? s.type ?? "Cuenta de Ahorro");
            const displayType =
              rawType.toLowerCase() === "savings" || rawType.toLowerCase() === "ahorro"
                ? "Cuenta de Ahorro"
                : rawType.toLowerCase() === "dpf"
                ? "DPF"
                : rawType.toLowerCase() === "cts"
                ? "CTS"
                : rawType;
            return {
              id: s.id,
              entity:
                s.entity ?? s.institution ?? s.bank_name ?? s.bank ?? "Entidad",
              product_name: s.product_name ?? s.name ?? s.product ?? "Producto",
              product_type: displayType,
              currency: cur,
              trea: Number(
                s.trea ??
                  s.trea_percentage ??
                  s.trea_rate ??
                  s.rate ??
                  s.interest_rate ??
                  s.annual_rate ??
                  s.tea ??
                  0
              ),
              min_amount: formatMinAmountDisplay(s.min_amount, cur),
              badge: s.badge ?? null,
              fsd_covered: s.fsd_covered ?? true,
            };
          });
          normalizedSav.sort((a, b) => b.trea - a.trea);
          setSavingsProducts(normalizedSav);
        }
      } catch (err) {
        setDataError(
          err instanceof Error ? err.message : "Error cargando datos de Supabase"
        );
      } finally {
        setDataLoading(false);
      }
    },
    [supabase]
  );

  // Sync auth session
  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!mounted) return;
        const currentUser = data.user ?? null;
        setUser(currentUser);
        setAuthLoading(false);
        if (currentUser) {
          loadAllData(currentUser);
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        loadAllData(nextUser);
      } else {
        setAccounts([]);
        setCategories([]);
        setTransactions([]);
        setProfileRole(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadAllData]);

  const refreshData = useCallback(async () => {
    if (user) {
      await loadAllData(user);
    }
  }, [user, loadAllData]);

  const clearOtherDefaults = async (activeUserId: string, exceptId?: string) => {
    let query = supabase
      .from("accounts")
      .update({ is_default: false })
      .eq("user_id", activeUserId);
    if (exceptId) {
      query = query.neq("id", exceptId);
    }
    await query;
  };

  const createAccount = async (input: AccountInput) => {
    if (!user) return { error: "Debes iniciar sesión." };

    const isCard = isCreditCard(input.type);
    const hasAnyDefault = accounts.some((a) => a.is_default && !isCreditCard(a.type));
    const shouldBeDefault =
      !isCard &&
      (Boolean(input.is_default) ||
        accounts.filter((a) => !isCreditCard(a.type)).length === 0 ||
        !hasAnyDefault);

    if (shouldBeDefault && accounts.length > 0) {
      await clearOtherDefaults(user.id);
    }

    const payload = {
      user_id: user.id,
      name: input.name.trim(),
      type: input.type,
      balance: Math.max(0, Number(input.balance) || 0),
      currency: input.currency,
      is_default: shouldBeDefault,
      linked_methods: input.type === "debit" ? input.linked_methods || [] : [],
      credit_limit: isCard ? Number(input.credit_limit) || 0 : null,
      billing_cycle_day: isCard ? input.billing_cycle_day || null : null,
      payment_due_day: isCard ? input.payment_due_day || null : null,
    };

    const { data, error } = await supabase
      .from("accounts")
      .insert(payload)
      .select("*")
      .single();

    if (error) return { error: error.message };

    if (data) {
      const created = mapAccountRow(data as Record<string, unknown>);
      setAccounts((prev) => {
        const updatedPrev = shouldBeDefault
          ? prev.map((a) => ({ ...a, is_default: false }))
          : prev;
        return [...updatedPrev, created];
      });
    }
    return {};
  };

  const updateAccount = async (id: string, input: AccountInput) => {
    if (!user) return { error: "Debes iniciar sesión." };

    const shouldBeDefault = Boolean(input.is_default);
    if (shouldBeDefault) {
      await clearOtherDefaults(user.id, id);
    }

    const isCard = isCreditCard(input.type);
    const payload = {
      name: input.name.trim(),
      type: input.type,
      balance: Number(input.balance) || 0,
      currency: input.currency,
      is_default: shouldBeDefault,
      linked_methods: input.type === "debit" ? input.linked_methods || [] : [],
      credit_limit: isCard ? Number(input.credit_limit) || 0 : null,
      billing_cycle_day: isCard ? input.billing_cycle_day || null : null,
      payment_due_day: isCard ? input.payment_due_day || null : null,
    };

    const { data, error } = await supabase
      .from("accounts")
      .update(payload)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error) return { error: error.message };

    if (data) {
      const updated = mapAccountRow(data as Record<string, unknown>);
      setAccounts((prev) =>
        prev.map((a) => {
          if (a.id === id) return updated;
          return shouldBeDefault ? { ...a, is_default: false } : a;
        })
      );
    }
    return {};
  };

  const setDefaultAccount = async (id: string) => {
    if (!user) return { error: "Debes iniciar sesión." };

    await clearOtherDefaults(user.id, id);
    const { error } = await supabase
      .from("accounts")
      .update({ is_default: true })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error: error.message };

    setAccounts((prev) =>
      prev.map((a) => ({ ...a, is_default: a.id === id }))
    );
    return {};
  };

  const deleteAccount = async (id: string) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const target = accounts.find((a) => a.id === id);

    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { error: error.message };

    const remaining = accounts.filter((a) => a.id !== id);
    if (target?.is_default && remaining.length > 0) {
      const nextDefault = remaining[0];
      await supabase
        .from("accounts")
        .update({ is_default: true })
        .eq("id", nextDefault.id)
        .eq("user_id", user.id);
      setAccounts(
        remaining.map((a, idx) => ({ ...a, is_default: idx === 0 }))
      );
    } else {
      setAccounts(remaining);
    }
    return {};
  };

  /**
   * Computes the new balance of an account when applying (sign = +1) or reverting (sign = -1) a transaction.
   * Accounting rules:
   * - Own money (cash / debit / independent_wallet):
   *     expense -> balance - amount
   *     income  -> balance + amount
   *     transfer (origin) -> balance - amount
   *     transfer (dest)   -> balance + amount
   * - Credit card (balance represents current DEBT):
   *     expense -> balance + amount (increases debt)
   *     income  -> max(0, balance - amount) (refund/cashback reduces debt)
   *     transfer (dest = card payment) -> max(0, balance - amount) (reduces debt)
   */
  const computeNextBalance = (
    acc: Account,
    txType: TransactionType,
    amount: number,
    role: "origin" | "destination",
    direction: 1 | -1
  ): number => {
    const card = isCreditCard(acc.type);
    let delta = 0;

    if (role === "origin") {
      if (txType === "expense") {
        delta = card ? amount : -amount;
      } else if (txType === "income") {
        delta = card ? -amount : amount;
      } else if (txType === "transfer") {
        delta = card ? amount : -amount;
      }
    } else {
      // destination of a transfer
      delta = card ? -amount : amount;
    }

    const next = Number((acc.balance + delta * direction).toFixed(2));
    return card ? Math.max(0, next) : next;
  };

  const addTransaction = async (input: {
    amount: number;
    type: TransactionType;
    category_id?: string | null;
    account_id: string;
    to_account_id?: string | null;
    description: string;
    date?: string;
  }) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const amount = Number(input.amount);
    if (!amount || amount <= 0) return { error: "El monto debe ser mayor a 0." };

    const txPayload: Record<string, unknown> = {
      user_id: user.id,
      account_id: input.account_id,
      category_id: input.type === "expense" ? input.category_id || null : null,
      amount,
      type: input.type,
      description: input.description.trim(),
      date: input.date || new Date().toISOString(),
    };

    if (input.type === "transfer" && input.to_account_id) {
      txPayload.to_account_id = input.to_account_id;
    }

    let { data, error } = await supabase
      .from("transactions")
      .insert(txPayload)
      .select("*")
      .single();

    if (error && txPayload.to_account_id && error.message.includes("to_account_id")) {
      delete txPayload.to_account_id;
      const retry = await supabase
        .from("transactions")
        .insert(txPayload)
        .select("*")
        .single();
      data = retry.data;
      error = retry.error;
    }

    if (error) return { error: error.message };

    // Apply accounting rules to origin account
    const originAcc = accounts.find((a) => a.id === input.account_id);
    let nextOriginBalance: number | null = null;
    if (originAcc) {
      nextOriginBalance = computeNextBalance(
        originAcc,
        input.type,
        amount,
        "origin",
        1
      );
      await supabase
        .from("accounts")
        .update({ balance: nextOriginBalance })
        .eq("id", originAcc.id)
        .eq("user_id", user.id);
    }

    // Apply accounting rules to destination account on transfer (including card payment!)
    const destAcc =
      input.type === "transfer" && input.to_account_id
        ? accounts.find((a) => a.id === input.to_account_id)
        : undefined;
    let nextDestBalance: number | null = null;
    if (destAcc) {
      nextDestBalance = computeNextBalance(
        destAcc,
        "transfer",
        amount,
        "destination",
        1
      );
      await supabase
        .from("accounts")
        .update({ balance: nextDestBalance })
        .eq("id", destAcc.id)
        .eq("user_id", user.id);
    }

    setAccounts((prev) =>
      prev.map((a) => {
        if (originAcc && a.id === originAcc.id && nextOriginBalance !== null) {
          return { ...a, balance: nextOriginBalance };
        }
        if (destAcc && a.id === destAcc.id && nextDestBalance !== null) {
          return { ...a, balance: nextDestBalance };
        }
        return a;
      })
    );

    if (data) {
      const inserted: Transaction = {
        id: data.id,
        user_id: data.user_id,
        account_id: data.account_id,
        to_account_id: data.to_account_id ?? input.to_account_id ?? null,
        category_id: data.category_id ?? null,
        amount: Number(data.amount),
        type: data.type as TransactionType,
        description: data.description ?? "",
        date: data.date ?? data.created_at ?? new Date().toISOString(),
        created_at: data.created_at,
      };
      setTransactions((prev) => [inserted, ...prev]);
    }

    return {};
  };

  const payCreditCard = async (input: {
    fromAccountId: string;
    creditCardId: string;
    amount: number;
    description?: string;
  }) => {
    const card = accounts.find((a) => a.id === input.creditCardId);
    const desc =
      input.description?.trim() ||
      `Pago tarjeta ${card ? card.name : "de crédito"}`;

    return addTransaction({
      amount: input.amount,
      type: "transfer",
      account_id: input.fromAccountId,
      to_account_id: input.creditCardId,
      category_id: null,
      description: desc,
    });
  };

  const deleteTransaction = async (id: string) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const existing = transactions.find((t) => t.id === id);
    if (!existing) return {};

    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return { error: error.message };

    const originAcc = accounts.find((a) => a.id === existing.account_id);
    let nextOriginBalance: number | null = null;
    if (originAcc) {
      nextOriginBalance = computeNextBalance(
        originAcc,
        existing.type,
        existing.amount,
        "origin",
        -1
      );
      await supabase
        .from("accounts")
        .update({ balance: nextOriginBalance })
        .eq("id", originAcc.id)
        .eq("user_id", user.id);
    }

    const destAcc =
      existing.type === "transfer" && existing.to_account_id
        ? accounts.find((a) => a.id === existing.to_account_id)
        : undefined;
    let nextDestBalance: number | null = null;
    if (destAcc) {
      nextDestBalance = computeNextBalance(
        destAcc,
        "transfer",
        existing.amount,
        "destination",
        -1
      );
      await supabase
        .from("accounts")
        .update({ balance: nextDestBalance })
        .eq("id", destAcc.id)
        .eq("user_id", user.id);
    }

    setAccounts((prev) =>
      prev.map((a) => {
        if (originAcc && a.id === originAcc.id && nextOriginBalance !== null) {
          return { ...a, balance: nextOriginBalance };
        }
        if (destAcc && a.id === destAcc.id && nextDestBalance !== null) {
          return { ...a, balance: nextDestBalance };
        }
        return a;
      })
    );

    setTransactions((prev) => prev.filter((t) => t.id !== id));
    return {};
  };

  const updateCategoryLimit = async (categoryId: string, monthlyLimit: number) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const safeLimit = Math.max(0, Number(monthlyLimit) || 0);
    const { error } = await supabase
      .from("categories")
      .update({ monthly_limit: safeLimit })
      .eq("id", categoryId)
      .eq("user_id", user.id);

    if (error) return { error: error.message };
    setCategories((prev) =>
      prev.map((c) =>
        c.id === categoryId ? { ...c, monthly_limit: safeLimit } : c
      )
    );
    return {};
  };

  const createCategory = async (input: {
    name: string;
    monthly_limit: number;
    icon?: string;
  }) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: user.id,
        name: input.name.trim(),
        type: "expense",
        monthly_limit: Math.max(0, Number(input.monthly_limit) || 0),
        icon: input.icon || "📦",
      })
      .select("*")
      .single();

    if (error) return { error: error.message };
    if (data) {
      setCategories((prev) => [
        ...prev,
        {
          id: data.id,
          user_id: data.user_id,
          name: data.name,
          type: data.type || "expense",
          monthly_limit: Number(data.monthly_limit ?? 0),
          icon: data.icon ?? null,
        },
      ]);
    }
    return {};
  };

  const executeAdaptiveSavingsWrite = async (
    mode: "insert" | "update",
    input: {
      entity: string;
      product_name: string;
      product_type: string;
      currency: Currency;
      trea: number;
      min_amount: number;
      badge: string | null;
      fsd_covered: boolean;
    },
    id?: string
  ): Promise<{ data?: Record<string, unknown>; error?: string }> => {
    const payload: Record<string, unknown> = {
      entity: input.entity,
      product_name: input.product_name,
      product_type: input.product_type,
      currency: input.currency,
      trea: input.trea,
      min_amount: input.min_amount,
      badge: input.badge,
      fsd_covered: input.fsd_covered,
    };

    let lastAddedCol: string | null = null;
    const typeCandidates =
      input.product_type === "Cuenta de Ahorro"
        ? ["Cuenta de Ahorro", "savings", "Ahorro", "ahorro"]
        : input.product_type === "DPF"
        ? ["DPF", "dpf", "term_deposit"]
        : ["CTS", "cts"];
    let typeCandidateIdx = 0;

    for (let attempt = 0; attempt < 16; attempt++) {
      const res =
        mode === "insert"
          ? await supabase.from("savings_products").insert(payload).select("*").single()
          : await supabase
              .from("savings_products")
              .update(payload)
              .eq("id", id as string)
              .select("*")
              .single();

      if (!res.error) {
        return { data: res.data as Record<string, unknown> };
      }

      const msg = res.error.message || "";

      // Case 1: NOT NULL constraint on an existing column
      const notNullMatch = msg.match(/null value in column "([^"]+)"/i);
      if (notNullMatch?.[1]) {
        const missingCol = notNullMatch[1];
        if (!(missingCol in payload)) {
          payload[missingCol] = getFallbackValueForColumn(missingCol, input);
          lastAddedCol = missingCol;
          continue;
        }
      }

      // Case 2: Unknown column in schema cache -> remove and retry
      const unknownColMatch = msg.match(/Could not find the '([^']+)' column/i);
      if (unknownColMatch?.[1] && unknownColMatch[1] in payload) {
        delete payload[unknownColMatch[1]];
        continue;
      }

      // Case 3: Type mismatch on the last auto-added column (numeric/int/bool/date)
      if (lastAddedCol && lastAddedCol in payload) {
        if (/invalid input syntax for type (numeric|integer|bigint|double|real|smallint)/i.test(msg)) {
          payload[lastAddedCol] = /(trea|rate|tea|apy|percent|tasa)/i.test(lastAddedCol)
            ? input.trea
            : 0;
          continue;
        }
        if (/invalid input syntax for type boolean/i.test(msg)) {
          payload[lastAddedCol] = true;
          continue;
        }
        if (/invalid input syntax for type (timestamp|date)/i.test(msg)) {
          payload[lastAddedCol] = new Date().toISOString();
          continue;
        }
      }

      // Case 4: Check constraint on type / product_type -> try next standard enum value
      if (/violates check constraint/i.test(msg) && typeCandidateIdx + 1 < typeCandidates.length) {
        typeCandidateIdx += 1;
        const nextTypeVal = typeCandidates[typeCandidateIdx];
        if ("type" in payload) payload.type = nextTypeVal;
        if ("product_type" in payload) payload.product_type = nextTypeVal;
        continue;
      }

      return { error: msg };
    }

    return { error: "No se pudo sincronizar el esquema de savings_products." };
  };

  const createSavingsProduct = async (input: Omit<SavingsProduct, "id">) => {
    const cleanInput = {
      entity: input.entity.trim(),
      product_name: input.product_name.trim(),
      product_type: input.product_type,
      currency: input.currency,
      trea: Number(input.trea) || 0,
      min_amount: parseMinAmountNumeric(input.min_amount),
      badge: input.badge?.trim() || null,
      fsd_covered: Boolean(input.fsd_covered),
    };

    const { data, error } = await executeAdaptiveSavingsWrite("insert", cleanInput);
    if (error) return { error };

    if (data) {
      const cur = ((data.currency as Currency) || cleanInput.currency) as Currency;
      const next: SavingsProduct = {
        id: String(data.id),
        entity: String(data.entity ?? data.institution ?? cleanInput.entity),
        product_name: String(data.product_name ?? data.name ?? cleanInput.product_name),
        product_type: String(data.product_type ?? data.type ?? cleanInput.product_type),
        currency: cur,
        trea: Number(data.trea ?? data.rate ?? data.trea_rate ?? cleanInput.trea),
        min_amount: formatMinAmountDisplay(data.min_amount ?? cleanInput.min_amount, cur),
        badge: (data.badge as string | null) ?? cleanInput.badge,
        fsd_covered: Boolean(data.fsd_covered ?? cleanInput.fsd_covered),
      };
      setSavingsProducts((prev) =>
        [...prev, next].sort((a, b) => b.trea - a.trea)
      );
    }
    return {};
  };

  const updateSavingsProduct = async (
    id: string,
    input: Omit<SavingsProduct, "id">
  ) => {
    const cleanInput = {
      entity: input.entity.trim(),
      product_name: input.product_name.trim(),
      product_type: input.product_type,
      currency: input.currency,
      trea: Number(input.trea) || 0,
      min_amount: parseMinAmountNumeric(input.min_amount),
      badge: input.badge?.trim() || null,
      fsd_covered: Boolean(input.fsd_covered),
    };

    const { error } = await executeAdaptiveSavingsWrite("update", cleanInput, id);
    if (error) return { error };

    setSavingsProducts((prev) =>
      prev
        .map((p) =>
          p.id === id
            ? {
                ...input,
                id,
                min_amount: formatMinAmountDisplay(cleanInput.min_amount, input.currency),
              }
            : p
        )
        .sort((a, b) => b.trea - a.trea)
    );
    return {};
  };

  const deleteSavingsProduct = async (id: string) => {
    const { error } = await supabase
      .from("savings_products")
      .delete()
      .eq("id", id);
    if (error) return { error: error.message };
    setSavingsProducts((prev) => prev.filter((p) => p.id !== id));
    return {};
  };

  const seedSavingsProducts = async () => {
    const inserted: SavingsProduct[] = [];
    for (const item of SEED_SAVINGS_PRODUCTS) {
      const cleanInput = {
        entity: item.entity,
        product_name: item.product_name,
        product_type: item.product_type,
        currency: item.currency as Currency,
        trea: item.trea,
        min_amount: item.min_amount,
        badge: item.badge,
        fsd_covered: item.fsd_covered,
      };
      const { data, error } = await executeAdaptiveSavingsWrite("insert", cleanInput);
      if (error) return { error };
      if (data) {
        const cur = ((data.currency as Currency) || cleanInput.currency) as Currency;
        inserted.push({
          id: String(data.id),
          entity: String(data.entity ?? data.institution ?? cleanInput.entity),
          product_name: String(data.product_name ?? data.name ?? cleanInput.product_name),
          product_type: String(data.product_type ?? data.type ?? cleanInput.product_type),
          currency: cur,
          trea: Number(data.trea ?? data.rate ?? data.trea_rate ?? cleanInput.trea),
          min_amount: formatMinAmountDisplay(data.min_amount ?? cleanInput.min_amount, cur),
          badge: (data.badge as string | null) ?? cleanInput.badge,
          fsd_covered: Boolean(data.fsd_covered ?? cleanInput.fsd_covered),
        });
      }
    }
    setSavingsProducts(inserted.sort((a, b) => b.trea - a.trea));
    return {};
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setAccounts([]);
    setCategories([]);
    setTransactions([]);
    setProfileRole(null);
    router.push("/auth/login");
    router.refresh();
  };

  const defaultAccount = useMemo(() => {
    return accounts.find((a) => a.is_default) || accounts[0] || null;
  }, [accounts]);

  const metrics = useMemo(() => {
    // NEVER mix own money with credit card debt
    const availableBalance = accounts
      .filter((a) => !isCreditCard(a.type))
      .reduce((sum, a) => sum + a.balance, 0);

    const totalCreditDebt = accounts
      .filter((a) => isCreditCard(a.type))
      .reduce((sum, a) => sum + Math.max(0, a.balance), 0);

    const totalCreditLimit = accounts
      .filter((a) => isCreditCard(a.type))
      .reduce((sum, a) => sum + Math.max(0, a.credit_limit || 0), 0);

    const monthTxs = transactions.filter((t) => isCurrentMonth(t.date));

    const monthlyIncome = monthTxs
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const monthlyExpenses = monthTxs
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const savingsGoalAmount = (monthlyIncome * savingsGoalPercent) / 100;
    const freeToSpend = monthlyIncome - savingsGoalAmount - monthlyExpenses;
    const expenseRatio =
      monthlyIncome > 0
        ? Math.round((monthlyExpenses / monthlyIncome) * 100)
        : monthlyExpenses > 0
        ? 100
        : 0;

    return {
      totalBalance: availableBalance,
      availableBalance,
      totalCreditDebt,
      totalCreditLimit,
      monthlyIncome,
      monthlyExpenses,
      savingsGoalAmount,
      freeToSpend,
      expenseRatio,
    };
  }, [accounts, transactions, savingsGoalPercent]);

  const isAdmin = useMemo(
    () => isAdminUser(user, profileRole),
    [user, profileRole]
  );

  return (
    <FaroContext.Provider
      value={{
        user,
        isAdmin,
        authLoading,
        dataLoading,
        dataError,
        accounts,
        defaultAccount,
        categories,
        transactions,
        savingsProducts,
        savingsGoalPercent,
        setSavingsGoalPercent,
        quickAddOpen,
        setQuickAddOpen,
        quickAddDraft,
        setQuickAddDraft,
        ...metrics,
        refreshData,
        createAccount,
        updateAccount,
        setDefaultAccount,
        deleteAccount,
        payCreditCard,
        addTransaction,
        deleteTransaction,
        updateCategoryLimit,
        createCategory,
        createSavingsProduct,
        updateSavingsProduct,
        deleteSavingsProduct,
        seedSavingsProducts,
        signOut,
      }}
    >
      {children}
    </FaroContext.Provider>
  );
}

export function useFaro() {
  const ctx = useContext(FaroContext);
  if (!ctx) throw new Error("useFaro must be used inside FaroProvider");
  return ctx;
}
