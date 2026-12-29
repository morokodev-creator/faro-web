"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Download,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useFaro } from "@/context/FaroContext";
import { createClient } from "@/utils/supabase/client";
import { cn } from "@/lib/format";
import type { Currency, SavingsProduct } from "@/lib/types";

interface AdminUserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
}

const EMPTY_FORM: Omit<SavingsProduct, "id"> = {
  entity: "",
  product_name: "",
  product_type: "Cuenta de Ahorro",
  currency: "PEN",
  trea: 6.5,
  min_amount: "0",
  badge: "",
  fsd_covered: true,
};

function AdminPageContent() {
  const searchParams = useSearchParams();
  const {
    user,
    isAdmin,
    authLoading,
    savingsProducts,
    createSavingsProduct,
    updateSavingsProduct,
    deleteSavingsProduct,
    seedSavingsProducts,
  } = useFaro();

  const supabase = useMemo(() => createClient(), []);

  const tab: "savings" | "users" =
    searchParams.get("tab") === "users" ? "users" : "savings";

  // Savings CRUD state
  const [form, setForm] = useState<Omit<SavingsProduct, "id">>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [savingsFeedback, setSavingsFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Users DB state
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [usersFeedback, setUsersFeedback] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    const { data, error } = await supabase.from("profiles").select("*");
    setUsersLoading(false);
    if (error) {
      setUsersError(error.message);
      return;
    }
    if (data) {
      const normalized: AdminUserRow[] = data.map((row) => ({
        id: row.id,
        email: row.email || "—",
        full_name: row.full_name || "Sin nombre",
        role: row.role || "user",
        created_at: row.created_at || "",
      }));
      normalized.sort(
        (a, b) =>
          new Date(b.created_at || 0).getTime() -
          new Date(a.created_at || 0).getTime()
      );
      setUsers(normalized);
    }
  }, [supabase]);

  useEffect(() => {
    if (isAdmin && tab === "users") {
      loadUsers();
    }
  }, [isAdmin, tab, loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, searchQuery]);

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingsFeedback(null);

    if (!form.entity.trim() || !form.product_name.trim()) {
      setSavingsFeedback({
        type: "err",
        text: "Completa el nombre de la entidad financiera y del producto.",
      });
      return;
    }

    const parsedTrea = Number(form.trea);
    if (Number.isNaN(parsedTrea) || parsedTrea <= 0 || parsedTrea > 100) {
      setSavingsFeedback({
        type: "err",
        text: "Ingresa una TREA (%) válida mayor a 0 y menor o igual a 100.",
      });
      return;
    }

    const sanitizedMin = String(form.min_amount ?? "0").replace(/[^0-9.]/g, "");
    const parsedMin = sanitizedMin === "" ? 0 : Number(sanitizedMin);
    if (Number.isNaN(parsedMin) || parsedMin < 0) {
      setSavingsFeedback({
        type: "err",
        text: "Ingresa un monto mínimo válido (0 si no tiene mínimo).",
      });
      return;
    }

    const cleanForm: Omit<SavingsProduct, "id"> = {
      ...form,
      entity: form.entity.trim(),
      product_name: form.product_name.trim(),
      trea: parsedTrea,
      min_amount: String(parsedMin),
      badge: form.badge?.trim() || "",
    };

    setSavingProduct(true);

    const res = editingId
      ? await updateSavingsProduct(editingId, cleanForm)
      : await createSavingsProduct(cleanForm);

    setSavingProduct(false);
    if (res.error) {
      setSavingsFeedback({ type: "err", text: res.error });
      return;
    }

    setSavingsFeedback({
      type: "ok",
      text: editingId
        ? "Tasa actualizada en el ranking oficial."
        : "Producto agregado al ranking oficial de FARO.",
    });
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEditProduct = (p: SavingsProduct) => {
    setEditingId(p.id);
    const cleanedMin = p.min_amount
      ? p.min_amount.replace(/[^0-9.]/g, "") || "0"
      : "0";
    setForm({
      entity: p.entity,
      product_name: p.product_name,
      product_type: p.product_type,
      currency: p.currency,
      trea: p.trea,
      min_amount: cleanedMin,
      badge: p.badge || "",
      fsd_covered: Boolean(p.fsd_covered),
    });
    setSavingsFeedback(null);
  };

  const handleSeed = async () => {
    setSeeding(true);
    setSavingsFeedback(null);
    const res = await seedSavingsProducts();
    setSeeding(false);
    if (res.error) {
      setSavingsFeedback({ type: "err", text: res.error });
    } else {
      setSavingsFeedback({
        type: "ok",
        text: "Top 5 oficial cargado en Supabase correctamente.",
      });
    }
  };

  const handleToggleAdminRole = async (target: AdminUserRow) => {
    if (target.id === user?.id) return;
    const nextRole = target.role === "admin" ? "user" : "admin";
    setUpdatingRoleId(target.id);
    setUsersError(null);
    setUsersFeedback(null);

    const { error } = await supabase
      .from("profiles")
      .update({ role: nextRole })
      .eq("id", target.id);

    setUpdatingRoleId(null);

    if (error) {
      setUsersError(error.message);
      return;
    }

    setUsers((prev) =>
      prev.map((u) => (u.id === target.id ? { ...u, role: nextRole } : u))
    );
    setUsersFeedback(
      nextRole === "admin"
        ? `${target.full_name} ahora es administrador.`
        : `Se quitó el rol de administrador a ${target.full_name}.`
    );
    setTimeout(() => setUsersFeedback(null), 4000);
  };

  const handleExportExcel = () => {
    const headers = ["ID", "Nombre Completo", "Correo Electrónico", "Rol", "Fecha de Registro"];
    const escapeCell = (val: string) => `"${String(val || "").replace(/"/g, '""')}"`;

    const rows = filteredUsers.map((u) => [
      escapeCell(u.id),
      escapeCell(u.full_name),
      escapeCell(u.email),
      escapeCell(u.role),
      escapeCell(
        u.created_at
          ? new Date(u.created_at).toLocaleString("es-PE")
          : ""
      ),
    ]);

    // UTF-8 BOM (\uFEFF) ensures Microsoft Excel renders accents (á, é, í, ó, ú, ñ) cleanly
    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute("download", `faro-usuarios-${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (authLoading) {
    return (
      <AppShell>
        <div className="py-20 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" />
          Verificando permisos de administrador...
        </div>
      </AppShell>
    );
  }

  if (!isAdmin) {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto my-12 bg-white rounded-3xl p-8 border border-slate-100 shadow-faro-card text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-faro-red-light text-faro-red mx-auto flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-extrabold text-faro-navy">
            Acceso restringido a Administradores
          </h1>
          <p className="text-xs text-faro-slate leading-relaxed">
            Tu cuenta (<strong>{user?.email}</strong>) no tiene rol de administrador. Para habilitarte como admin, asigna{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100 text-faro-navy">
              role = &apos;admin&apos;
            </code>{" "}
            en tu fila de <code className="px-1.5 py-0.5 rounded bg-slate-100">profiles</code> o agrega tu correo a{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100">NEXT_PUBLIC_ADMIN_EMAILS</code> en{" "}
            <code className="px-1.5 py-0.5 rounded bg-slate-100">.env.local</code>.
          </p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Admin Header */}
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-amber-dark mb-1">
            <ShieldCheck className="w-4 h-4" />
            Panel de Administración · FARO
          </div>
          <h1 className="text-2xl font-extrabold text-faro-navy tracking-tight">
            {tab === "users" ? "Base de Datos de Usuarios" : "Guía de Ahorros (Top 5)"}
          </h1>
          <p className="text-xs text-faro-slate mt-0.5">
            {tab === "users"
              ? "Consulta tus usuarios registrados y exporta el listado a Excel."
              : "Administra y publica el ranking oficial de tasas de ahorro de FARO."}
          </p>
        </div>

        {/* TAB 1: SAVINGS RATES MANAGER */}
        {tab === "savings" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Form */}
            <section className="lg:col-span-5 bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100 h-fit">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-extrabold text-faro-navy">
                  {editingId ? "Editar tasa publicada" : "Publicar nueva tasa"}
                </h2>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(EMPTY_FORM);
                    }}
                    className="text-xs font-semibold text-slate-400 hover:text-faro-navy flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancelar
                  </button>
                )}
              </div>

              {savingsFeedback && (
                <div
                  className={cn(
                    "mb-4 rounded-xl px-3.5 py-2.5 text-xs font-medium border",
                    savingsFeedback.type === "ok"
                      ? "bg-faro-emerald-light border-emerald-200 text-faro-emerald"
                      : "bg-faro-red-light border-red-200 text-faro-red"
                  )}
                >
                  {savingsFeedback.text}
                </div>
              )}

              <form onSubmit={handleSaveProduct} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1">
                    Entidad financiera
                  </label>
                  <input
                    type="text"
                    required
                    value={form.entity}
                    onChange={(e) => setForm({ ...form, entity: e.target.value })}
                    placeholder="Ej. Financiera Efectiva, Banco Pichincha..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1">
                    Nombre del producto
                  </label>
                  <input
                    type="text"
                    required
                    value={form.product_name}
                    onChange={(e) =>
                      setForm({ ...form, product_name: e.target.value })
                    }
                    placeholder="Ej. Depósito a Plazo Fijo 360 días"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-faro-slate mb-1">
                      Tipo
                    </label>
                    <select
                      value={form.product_type}
                      onChange={(e) =>
                        setForm({ ...form, product_type: e.target.value })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs font-semibold text-faro-ink"
                    >
                      <option value="Cuenta de Ahorro">Cuenta de Ahorro</option>
                      <option value="DPF">DPF</option>
                      <option value="CTS">CTS</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-faro-slate mb-1">
                      Moneda
                    </label>
                    <select
                      value={form.currency}
                      onChange={(e) =>
                        setForm({ ...form, currency: e.target.value as Currency })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs font-semibold text-faro-ink"
                    >
                      <option value="PEN">Soles (PEN)</option>
                      <option value="USD">Dólares (USD)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-faro-slate mb-1">
                      TREA (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={form.trea}
                      onChange={(e) =>
                        setForm({ ...form, trea: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs font-bold text-faro-navy tabular-money"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-faro-slate mb-1">
                      Monto mínimo (0 = sin mínimo)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.min_amount || "0"}
                      onChange={(e) =>
                        setForm({ ...form, min_amount: e.target.value })
                      }
                      placeholder="0"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs font-bold text-faro-navy tabular-money"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-faro-slate mb-1">
                    Etiqueta destacada (opcional)
                  </label>
                  <input
                    type="text"
                    value={form.badge || ""}
                    onChange={(e) => setForm({ ...form, badge: e.target.value })}
                    placeholder="Ej. Mejor tasa PEN, Liquidez inmediata"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs text-faro-ink"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-faro-slate cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(form.fsd_covered)}
                    onChange={(e) =>
                      setForm({ ...form, fsd_covered: e.target.checked })
                    }
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  Cubierto por Fondo de Seguro de Depósitos (FSD)
                </label>

                <button
                  type="submit"
                  disabled={savingProduct}
                  className="w-full py-3 rounded-2xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-60"
                >
                  {savingProduct ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  {editingId ? "Guardar cambios" : "Publicar en Guía de Ahorros"}
                </button>
              </form>
            </section>

            {/* Published List */}
            <section className="lg:col-span-7 bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div>
                  <h2 className="text-sm font-extrabold text-faro-navy">
                    Tasas publicadas ({savingsProducts.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Solo el Top 5 ordenado por TREA se muestra a los usuarios en `/savings-rates`.
                  </p>
                </div>

                {savingsProducts.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeed}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-faro-navy hover:bg-faro-navy-light text-white text-xs font-bold transition disabled:opacity-60"
                  >
                    {seeding ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-faro-amber" />
                    )}
                    Cargar Top 5 inicial
                  </button>
                )}
              </div>

              {savingsProducts.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Aún no hay tasas publicadas. Usa el formulario o pulsa &ldquo;Cargar Top 5 inicial&rdquo;.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {savingsProducts.map((p, idx) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-faro-bg/80 border border-slate-100"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-extrabold text-faro-navy">
                            #{idx + 1}
                          </span>
                          <p className="text-xs font-extrabold text-faro-navy truncate">
                            {p.entity}
                          </p>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-faro-slate">
                            {p.product_type} · {p.currency}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {p.product_name}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-extrabold text-faro-emerald tabular-money">
                          {p.trea.toFixed(2)}%
                        </span>
                        <button
                          type="button"
                          onClick={() => handleEditProduct(p)}
                          aria-label="Editar"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-faro-cobalt hover:bg-white transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavingsProduct(p.id)}
                          aria-label="Eliminar"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-faro-red hover:bg-faro-red-light transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: USERS DATABASE + EXCEL EXPORT */}
        {tab === "users" && (
          <section className="bg-white rounded-3xl p-5 sm:p-6 shadow-faro-card border border-slate-100 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-faro-navy">
                  Base de Datos de Usuarios ({filteredUsers.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Usuarios registrados en `profiles`. Exporta el listado completo en formato compatible con Excel.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadUsers}
                  disabled={usersLoading}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-faro-slate flex items-center gap-1.5 transition"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${usersLoading ? "animate-spin" : ""}`}
                  />
                  Actualizar
                </button>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={filteredUsers.length === 0}
                  className="px-4 py-2.5 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy text-xs font-extrabold flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  Exportar a Excel (.csv)
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre, correo o rol..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-faro-bg/50 text-xs text-faro-ink focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30"
              />
            </div>

            {usersError && (
              <div className="rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
                {usersError}
              </div>
            )}

            {usersFeedback && (
              <div className="rounded-xl bg-faro-emerald-light border border-emerald-200 px-3.5 py-2.5 text-xs text-faro-emerald font-medium">
                {usersFeedback}
              </div>
            )}

            {usersLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-4 h-4 animate-spin" />
                Cargando usuarios...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No se encontraron usuarios.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="py-2.5 pr-4 font-bold">Nombre</th>
                      <th className="py-2.5 pr-4 font-bold">Correo</th>
                      <th className="py-2.5 pr-4 font-bold">Rol</th>
                      <th className="py-2.5 pr-4 font-bold">Registro</th>
                      <th className="py-2.5 font-bold text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === user?.id;
                      const isUserAdmin = u.role === "admin";
                      const isUpdating = updatingRoleId === u.id;
                      return (
                        <tr key={u.id} className="hover:bg-faro-bg/50">
                          <td className="py-3 pr-4 font-bold text-faro-navy">
                            {u.full_name}
                          </td>
                          <td className="py-3 pr-4 text-faro-slate">{u.email}</td>
                          <td className="py-3 pr-4">
                            <span
                              className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                                isUserAdmin
                                  ? "bg-faro-cream text-faro-navy"
                                  : "bg-slate-100 text-faro-slate"
                              )}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-slate-500 tabular-money">
                            {u.created_at
                              ? new Date(u.created_at).toLocaleDateString("es-PE")
                              : "—"}
                          </td>
                          <td className="py-3 text-right">
                            {isSelf ? (
                              <span className="text-[11px] font-semibold text-slate-400">
                                Tu cuenta
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={isUpdating}
                                onClick={() => handleToggleAdminRole(u)}
                                className={cn(
                                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition disabled:opacity-50",
                                  isUserAdmin
                                    ? "bg-faro-red-light hover:bg-red-100 text-faro-red"
                                    : "bg-faro-navy hover:bg-faro-navy-light text-white"
                                )}
                              >
                                {isUpdating ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : isUserAdmin ? (
                                  <ShieldOff className="w-3.5 h-3.5" />
                                ) : (
                                  <ShieldCheck className="w-3.5 h-3.5 text-faro-amber" />
                                )}
                                {isUserAdmin ? "Quitar admin" : "Hacer admin"}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </AppShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-faro-bg" />}>
      <AdminPageContent />
    </Suspense>
  );
}
