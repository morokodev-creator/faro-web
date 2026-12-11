"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/utils/supabase/client";
import {
  ensureUserInitialized,
  SEED_SAVINGS_PRODUCTS,
} from "@/lib/supabase-onboarding";
import { isCurrentMonth } from "@/lib/format";
import { isAdminUser } from "@/lib/admin";
import type {
  Account,
  AccountType,
  Category,
  Currency,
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

interface FaroContextValue {
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  dataLoading: boolean;
  dataError: string | null;
  accounts: Account[];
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
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsGoalAmount: number;
  freeToSpend: number;
  expenseRatio: number;
  refreshData: () => Promise<void>;
  createAccount: (input: {
    name: string;
    type: AccountType;
    balance: number;
    currency: Currency;
  }) => Promise<{ error?: string }>;
  deleteAccount: (id: string) => Promise<{ error?: string }>;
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
  const [savingsGoalPercent, setSavingsGoalPercent] = useState<number>(20);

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
          supabase
            .from("accounts")
            .select("*")
            .eq("user_id", activeUser.id),
          supabase
            .from("categories")
            .select("*")
            .eq("user_id", activeUser.id),
          supabase
            .from("transactions")
            .select("*")
            .eq("user_id", activeUser.id),
          supabase
            .from("savings_products")
            .select("*"),
        ]);

        if (profRes.data) {
          setProfileRole((profRes.data as { role?: string | null }).role ?? null);
        }

        const errEntries = [
          accRes.error ? `[accounts] ${accRes.error.message}${accRes.error.hint ? ` (${accRes.error.hint})` : ""}` : null,
          catRes.error ? `[categories] ${catRes.error.message}${catRes.error.hint ? ` (${catRes.error.hint})` : ""}` : null,
          txRes.error ? `[transactions] ${txRes.error.message}${txRes.error.hint ? ` (${txRes.error.hint})` : ""}` : null,
          savRes.error ? `[savings_products] ${savRes.error.message}${savRes.error.hint ? ` (${savRes.error.hint})` : ""}` : null,
        ].filter(Boolean);

        if (errEntries.length > 0) {
          setDataError(errEntries.join(" | "));
        }

        if (accRes.data) {
          setAccounts(
            accRes.data.map((a) => ({
              id: a.id,
              user_id: a.user_id,
              name: a.name,
              type: (a.type || "cash") as AccountType,
              balance: Number(a.balance ?? 0),
              currency: (a.currency || "PEN") as Currency,
              created_at: a.created_at,
            }))
          );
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
            date: t.date ?? t.transaction_date ?? t.created_at ?? new Date().toISOString(),
            created_at: t.created_at,
          }));
          normalizedTxs.sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          setTransactions(normalizedTxs);
        }

        if (savRes.data) {
          const normalizedSav: SavingsProduct[] = savRes.data.map((s) => ({
            id: s.id,
            entity: s.entity ?? s.institution ?? s.bank_name ?? s.bank ?? "Entidad",
            product_name: s.product_name ?? s.name ?? s.product ?? "Producto",
            product_type: s.product_type ?? s.type ?? "Cuenta de Ahorro",
            currency: (s.currency || "PEN") as Currency,
            trea: Number(s.trea ?? s.trea_rate ?? s.rate ?? s.interest_rate ?? 0),
            min_amount: s.min_amount ?? null,
            badge: s.badge ?? null,
            fsd_covered: s.fsd_covered ?? true,
          }));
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

  const createAccount = async (input: {
    name: string;
    type: AccountType;
    balance: number;
    currency: Currency;
  }) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const { data, error } = await supabase
      .from("accounts")
      .insert({
        user_id: user.id,
        name: input.name.trim(),
        type: input.type,
        balance: Number(input.balance) || 0,
        currency: input.currency,
      })
      .select("*")
      .single();

    if (error) return { error: error.message };
    if (data) {
      setAccounts((prev) => [
        ...prev,
        {
          id: data.id,
          user_id: data.user_id,
          name: data.name,
          type: data.type as AccountType,
          balance: Number(data.balance ?? 0),
          currency: (data.currency || "PEN") as Currency,
          created_at: data.created_at,
        },
      ]);
    }
    return {};
  };

  const deleteAccount = async (id: string) => {
    if (!user) return { error: "Debes iniciar sesión." };
    const { error } = await supabase
      .from("accounts")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) return { error: error.message };
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    return {};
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

    // If `to_account_id` column does not exist yet in DB, retry without it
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

    // Update account balance(s) in Supabase
    const originAcc = accounts.find((a) => a.id === input.account_id);
    if (originAcc) {
      const originDelta = input.type === "income" ? amount : -amount;
      const nextOriginBalance = Number((originAcc.balance + originDelta).toFixed(2));
      await supabase
        .from("accounts")
        .update({ balance: nextOriginBalance })
        .eq("id", originAcc.id)
        .eq("user_id", user.id);

      setAccounts((prev) =>
        prev.map((a) =>
          a.id === originAcc.id ? { ...a, balance: nextOriginBalance } : a
        )
      );
    }

    if (input.type === "transfer" && input.to_account_id) {
      const destAcc = accounts.find((a) => a.id === input.to_account_id);
      if (destAcc) {
        const nextDestBalance = Number((destAcc.balance + amount).toFixed(2));
        await supabase
          .from("accounts")
          .update({ balance: nextDestBalance })
          .eq("id", destAcc.id)
          .eq("user_id", user.id);

        setAccounts((prev) =>
          prev.map((a) =>
            a.id === destAcc.id ? { ...a, balance: nextDestBalance } : a
          )
        );
      }
    }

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

    // Revert origin account balance
    const originAcc = accounts.find((a) => a.id === existing.account_id);
    if (originAcc) {
      const revertDelta =
        existing.type === "income" ? -existing.amount : existing.amount;
      const nextBalance = Number((originAcc.balance + revertDelta).toFixed(2));
      await supabase
        .from("accounts")
        .update({ balance: nextBalance })
        .eq("id", originAcc.id)
        .eq("user_id", user.id);

      setAccounts((prev) =>
        prev.map((a) =>
          a.id === originAcc.id ? { ...a, balance: nextBalance } : a
        )
      );
    }

    // Revert destination account balance if transfer
    if (existing.type === "transfer" && existing.to_account_id) {
      const destAcc = accounts.find((a) => a.id === existing.to_account_id);
      if (destAcc) {
        const nextDestBalance = Number((destAcc.balance - existing.amount).toFixed(2));
        await supabase
          .from("accounts")
          .update({ balance: nextDestBalance })
          .eq("id", destAcc.id)
          .eq("user_id", user.id);

        setAccounts((prev) =>
          prev.map((a) =>
            a.id === destAcc.id ? { ...a, balance: nextDestBalance } : a
          )
        );
      }
    }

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

  const createSavingsProduct = async (input: Omit<SavingsProduct, "id">) => {
    const { data, error } = await supabase
      .from("savings_products")
      .insert({
        entity: input.entity.trim(),
        product_name: input.product_name.trim(),
        product_type: input.product_type,
        currency: input.currency,
        trea: Number(input.trea) || 0,
        min_amount: input.min_amount?.trim() || null,
        badge: input.badge?.trim() || null,
        fsd_covered: Boolean(input.fsd_covered),
      })
      .select("*")
      .single();

    if (error) return { error: error.message };
    if (data) {
      const next: SavingsProduct = {
        id: data.id,
        entity: data.entity ?? input.entity,
        product_name: data.product_name ?? input.product_name,
        product_type: data.product_type ?? input.product_type,
        currency: (data.currency || input.currency) as Currency,
        trea: Number(data.trea ?? input.trea),
        min_amount: data.min_amount ?? null,
        badge: data.badge ?? null,
        fsd_covered: data.fsd_covered ?? true,
      };
      setSavingsProducts((prev) => [...prev, next].sort((a, b) => b.trea - a.trea));
    }
    return {};
  };

  const updateSavingsProduct = async (
    id: string,
    input: Omit<SavingsProduct, "id">
  ) => {
    const { error } = await supabase
      .from("savings_products")
      .update({
        entity: input.entity.trim(),
        product_name: input.product_name.trim(),
        product_type: input.product_type,
        currency: input.currency,
        trea: Number(input.trea) || 0,
        min_amount: input.min_amount?.trim() || null,
        badge: input.badge?.trim() || null,
        fsd_covered: Boolean(input.fsd_covered),
      })
      .eq("id", id);

    if (error) return { error: error.message };
    setSavingsProducts((prev) =>
      prev
        .map((p) => (p.id === id ? { ...input, id } : p))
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
    const { data, error } = await supabase
      .from("savings_products")
      .insert(SEED_SAVINGS_PRODUCTS.map((item) => ({ ...item })))
      .select("*");

    if (error) return { error: error.message };
    if (data) {
      const sorted = data
        .map((s) => ({
          id: s.id,
          entity: s.entity,
          product_name: s.product_name,
          product_type: s.product_type,
          currency: (s.currency || "PEN") as Currency,
          trea: Number(s.trea ?? 0),
          min_amount: s.min_amount ?? null,
          badge: s.badge ?? null,
          fsd_covered: s.fsd_covered ?? true,
        }))
        .sort((a, b) => b.trea - a.trea);
      setSavingsProducts(sorted);
    }
    return {};
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setAccounts([]);
    setCategories([]);
    setTransactions([]);
    router.push("/auth/login");
    router.refresh();
  };

  const metrics = useMemo(() => {
    const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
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
      totalBalance,
      monthlyIncome,
      monthlyExpenses,
      savingsGoalAmount,
      freeToSpend,
      expenseRatio,
    };
  }, [accounts, transactions, savingsGoalPercent]);

  const isAdmin = useMemo(() => isAdminUser(user, profileRole), [user, profileRole]);

  return (
    <FaroContext.Provider
      value={{
        user,
        isAdmin,
        authLoading,
        dataLoading,
        dataError,
        accounts,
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
        deleteAccount,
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
