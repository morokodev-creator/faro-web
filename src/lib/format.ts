import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { AccountType, Currency } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency: Currency = "PEN"): string {
  const symbol = currency === "PEN" ? "S/" : "$";
  const formatted = new Intl.NumberFormat("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));
  return `${amount < 0 ? "-" : ""}${symbol} ${formatted}`;
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return `Hoy, ${date.toLocaleTimeString("es-PE", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }

  return date.toLocaleDateString("es-PE", {
    day: "numeric",
    month: "short",
  });
}

export function isCurrentMonth(isoDate: string): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
}

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Efectivo",
  debit: "Débito",
  wallet: "Billetera Digital",
  credit: "Tarjeta de Crédito",
};

export function getCategoryVisual(name?: string | null, icon?: string | null) {
  const lower = (name || "").toLowerCase();
  if (lower.includes("aliment")) return { emoji: icon || "🍽️", bg: "bg-amber-100" };
  if (lower.includes("transport")) return { emoji: icon || "🚗", bg: "bg-blue-100" };
  if (lower.includes("hogar") || lower.includes("casa")) return { emoji: icon || "🏠", bg: "bg-indigo-100" };
  if (lower.includes("entreten")) return { emoji: icon || "🎬", bg: "bg-purple-100" };
  if (lower.includes("servici")) return { emoji: icon || "⚡", bg: "bg-cyan-100" };
  if (lower.includes("ahorr")) return { emoji: icon || "💰", bg: "bg-emerald-100" };
  if (lower.includes("salud")) return { emoji: icon || "🩺", bg: "bg-emerald-100" };
  if (lower.includes("ingres") || lower.includes("sueldo")) return { emoji: icon || "💵", bg: "bg-faro-emerald-light" };
  if (lower.includes("transfer")) return { emoji: icon || "🔁", bg: "bg-faro-cobalt-light" };
  return { emoji: icon || "📦", bg: "bg-slate-200" };
}
