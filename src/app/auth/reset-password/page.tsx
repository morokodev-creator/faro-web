"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getFriendlyAuthError } from "@/lib/auth-errors";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Tu contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden. Verifica ambos campos.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(getFriendlyAuthError(updateError.message));
        return;
      }

      setDone(true);
      setTimeout(() => {
        router.push("/dashboard");
        router.refresh();
      }, 1500);
    } catch (err) {
      setError(
        getFriendlyAuthError(err instanceof Error ? err.message : undefined)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-faro-bg flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-52 rounded-2xl bg-white px-4 py-3 border border-slate-100 mb-3">
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="w-full h-auto object-contain"
            />
          </div>
          <p className="text-sm text-faro-slate mt-1 max-w-xs">
            Ilumina tus decisiones financieras con claridad.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-faro-card border border-slate-100 p-6 sm:p-8">
          <h1 className="text-lg font-bold text-faro-ink mb-1">
            Crea tu nueva contraseña
          </h1>
          <p className="text-xs text-faro-slate mb-6">
            Elige una contraseña segura de al menos 6 caracteres.
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
              {error}
            </div>
          )}

          {done ? (
            <div className="rounded-2xl bg-faro-emerald-light border border-emerald-200 p-4 text-xs text-faro-emerald flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">¡Contraseña actualizada!</p>
                <p className="mt-1">
                  Te estamos llevando a tu Faro...
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                  Nueva contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm text-faro-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                  Confirmar contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm text-faro-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {loading ? "Guardando..." : "Guardar nueva contraseña"}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <Link
                  href="/auth/login"
                  className="text-xs font-bold text-faro-cobalt hover:underline"
                >
                  Volver a iniciar sesión
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
