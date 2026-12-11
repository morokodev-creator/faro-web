"use client";

import React, { useMemo, useState } from "react";
import { AlertCircle, Check, Edit3, Loader2, PieChart, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Rule8020Card } from "@/components/dashboard/Rule8020Card";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency, getCategoryVisual, isCurrentMonth } from "@/lib/format";

export default function BudgetsPage() {
  const {
    categories,
    transactions,
    updateCategoryLimit,
    createCategory,
    savingsGoalPercent,
    setSavingsGoalPercent,
    dataLoading,
  } = useFaro();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLimit, setDraftLimit] = useState<string>("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newLimit, setNewLimit] = useState("300");
  const [addingCat, setAddingCat] = useState(false);

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((t) => t.type === "expense" && isCurrentMonth(t.date) && t.category_id)
      .forEach((t) => {
        const cid = t.category_id as string;
        map[cid] = (map[cid] || 0) + t.amount;
      });
    return map;
  }, [transactions]);

  const totalBudgeted = categories.reduce((sum, c) => sum + c.monthly_limit, 0);
  const totalSpent = categories.reduce(
    (sum, c) => sum + (spentByCategory[c.id] || 0),
    0
  );

  const startEdit = (id: string, currentLimit: number) => {
    setEditingId(id);
    setDraftLimit(String(currentLimit));
  };

  const commitEdit = async (id: string) => {
    const val = parseFloat(draftLimit);
    if (!Number.isNaN(val) && val >= 0) {
      setSavingId(id);
      await updateCategoryLimit(id, val);
      setSavingId(null);
    }
    setEditingId(null);
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAddingCat(true);
    await createCategory({
      name: newName.trim(),
      monthly_limit: parseFloat(newLimit) || 0,
    });
    setAddingCat(false);
    setNewName("");
    setNewLimit("300");
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-cobalt mb-1">
              <PieChart className="w-3.5 h-3.5" />
              Control mensual real
            </div>
            <h1 className="text-2xl font-extrabold text-faro-navy tracking-tight">
              Presupuestos y Regla 80/20
            </h1>
            <p className="text-xs text-faro-slate mt-0.5">
              Verde &lt;80% · Amarillo 80–100% · Rojo &gt;100%. Edita el límite mensual de cualquier categoría.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-2.5 flex items-center gap-3">
            <span className="text-xs font-semibold text-faro-slate">
              Meta de ahorro:
            </span>
            <div className="flex items-center gap-1">
              {[15, 20, 25, 30].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setSavingsGoalPercent(pct)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-bold tabular-money transition",
                    savingsGoalPercent === pct
                      ? "bg-faro-navy text-white"
                      : "bg-slate-100 text-faro-slate hover:bg-slate-200"
                  )}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Regla 80/20 */}
        <Rule8020Card />

        {/* Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-faro-card">
            <p className="text-[11px] font-semibold text-slate-500">
              Presupuesto total
            </p>
            <p className="text-lg font-extrabold text-faro-navy tabular-money mt-1">
              {formatCurrency(totalBudgeted)}
            </p>
          </div>
          <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-faro-card">
            <p className="text-[11px] font-semibold text-slate-500">
              Gastado este mes
            </p>
            <p className="text-lg font-extrabold text-faro-ink tabular-money mt-1">
              {formatCurrency(totalSpent)}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-faro-cream rounded-2xl p-4 border border-amber-200">
            <p className="text-[11px] font-semibold text-faro-navy">
              Disponible presupuestado
            </p>
            <p
              className={`text-lg font-extrabold tabular-money mt-1 ${
                totalBudgeted - totalSpent >= 0
                  ? "text-faro-emerald"
                  : "text-faro-red"
              }`}
            >
              {formatCurrency(totalBudgeted - totalSpent)}
            </p>
          </div>
        </div>

        {/* Category Progress Bars */}
        <section className="bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-faro-navy">
              Categorías (Supabase)
            </h2>
            <span className="text-[11px] text-slate-500">
              Toca el lápiz para editar el tope mensual
            </span>
          </div>

          {dataLoading && categories.length === 0 ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" />
              Cargando categorías...
            </div>
          ) : (
            <div className="space-y-4">
              {categories.map((cat) => {
                const vis = getCategoryVisual(cat.name, cat.icon);
                const spent = spentByCategory[cat.id] || 0;
                const pct =
                  cat.monthly_limit > 0
                    ? Math.round((spent / cat.monthly_limit) * 100)
                    : spent > 0
                    ? 100
                    : 0;
                const clamped = Math.min(100, pct);
                const isOver = cat.monthly_limit > 0 && spent > cat.monthly_limit;
                const isNear = !isOver && pct >= 80;

                const barColor = isOver
                  ? "bg-faro-red"
                  : isNear
                  ? "bg-faro-amber"
                  : "bg-faro-emerald";

                return (
                  <div
                    key={cat.id}
                    className="p-3.5 rounded-2xl bg-faro-bg/70 border border-slate-100"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl ${vis.bg} flex items-center justify-center text-base shrink-0`}
                        >
                          {vis.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-faro-ink truncate">
                              {cat.name}
                            </p>
                            {isOver && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-faro-red-light text-faro-red">
                                <AlertCircle className="w-3 h-3" />
                                Excedido
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 tabular-money">
                            {pct}% utilizado este mes
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {editingId === cat.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              value={draftLimit}
                              onChange={(e) => setDraftLimit(e.target.value)}
                              className="w-24 px-2 py-1 rounded-lg border border-faro-cobalt text-xs font-bold text-faro-navy tabular-money bg-white focus:outline-none"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => commitEdit(cat.id)}
                              className="p-1.5 rounded-lg bg-faro-navy text-white"
                              aria-label="Guardar límite"
                            >
                              {savingId === cat.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="text-right tabular-money">
                              <span
                                className={`text-sm font-extrabold ${
                                  isOver ? "text-faro-red" : "text-faro-navy"
                                }`}
                              >
                                {formatCurrency(spent)}
                              </span>
                              <span className="text-xs text-slate-400">
                                {" "}
                                / {formatCurrency(cat.monthly_limit)}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => startEdit(cat.id, cat.monthly_limit)}
                              aria-label={`Editar presupuesto de ${cat.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-faro-cobalt hover:bg-white transition"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          barColor
                        )}
                        style={{ width: `${clamped}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add New Category Inline */}
          <form
            onSubmit={handleAddCategory}
            className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nueva categoría (ej. Educación, Mascotas)..."
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
            />
            <input
              type="number"
              value={newLimit}
              onChange={(e) => setNewLimit(e.target.value)}
              placeholder="Tope S/"
              className="w-full sm:w-28 px-3 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs font-bold text-faro-navy tabular-money focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
            />
            <button
              type="submit"
              disabled={addingCat || !newName.trim()}
              className="px-4 py-2.5 rounded-xl bg-faro-navy hover:bg-faro-navy-light text-white text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50"
            >
              {addingCat ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Agregar
            </button>
          </form>
        </section>
      </div>
    </AppShell>
  );
}
