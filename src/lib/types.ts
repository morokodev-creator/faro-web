export type AccountType =
  | "cash"
  | "debit"
  | "independent_wallet"
  | "credit_card";

export type LinkedMethod = "debit" | "yape" | "plin";

export type Currency = "PEN" | "USD";

export type TransactionType = "expense" | "income" | "transfer";

export interface Profile {
  id: string;
  email?: string | null;
  full_name?: string | null;
  role?: string | null;
}

export interface Account {
  id: string;
  user_id?: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: Currency;
  is_default: boolean;
  linked_methods: LinkedMethod[];
  credit_limit?: number | null;
  billing_cycle_day?: number | null;
  payment_due_day?: number | null;
  created_at?: string;
}

export interface Category {
  id: string;
  user_id?: string;
  name: string;
  type?: "expense" | "income";
  monthly_limit: number;
  icon?: string | null;
  color?: string | null;
  created_at?: string;
}

export interface Transaction {
  id: string;
  user_id?: string;
  account_id: string;
  to_account_id?: string | null;
  category_id?: string | null;
  amount: number;
  type: TransactionType;
  description: string;
  date: string;
  created_at?: string;
}

export interface SavingsProduct {
  id: string;
  entity: string;
  product_name: string;
  product_type: string;
  currency: Currency;
  trea: number;
  min_amount?: string | null;
  badge?: string | null;
  fsd_covered?: boolean;
}

export interface ParsedTransactionAI {
  amount: number;
  type: TransactionType;
  category: string;
  account: string;
  account_id?: string | null;
  description: string;
  source: "gemini" | "local-fallback";
}
