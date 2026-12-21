"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, Mail, User } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { ensureUserInitialized } from "@/lib/supabase-onboarding";
import { getFriendlyAuthError } from "@/lib/auth-errors";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      if (authError) {
        setError(getFriendlyAuthError(authError.message));
        return;
      }

      if (data.session && data.user) {
        await ensureUserInitialized(supabase, data.user, fullName.trim());
        router.push("/dashboard");
        router.refresh();
      } else {
        setSuccessMessage(
          "¡Cuenta creada! Revisa tu correo para confirmar tu cuenta y luego inicia sesión. Al entrar crearemos automáticamente tu perfil, cuenta Efectivo y categorías iniciales."
        );
      }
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
          <div className="w-48 rounded-2xl bg-white px-4 py-2.5 border border-slate-100 mb-3">
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="w-full h-auto object-contain"
            />
          </div>
          <p className="text-xs text-faro-slate mt-1">
            Empieza gratis con el plan Freemium y toma el control en 1 minuto.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-faro-card border border-slate-100 p-6 sm:p-8">
          {error && (
            <div className="mb-4 rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 rounded-xl bg-faro-emerald-light border border-emerald-200 px-3.5 py-3 text-xs text-faro-emerald font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p>{successMessage}</p>
                <Link
                  href="/auth/login"
                  className="inline-block mt-2 font-bold underline text-faro-navy"
                >
                  Ir a iniciar sesión →
                </Link>
              </div>
            </div>
          )}

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                Nombre completo
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ej. Valeria Mendoza"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm text-faro-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-faro-bg/50 text-sm text-faro-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-faro-slate mb-1.5">
                Contraseña (mín. 6 caracteres)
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {loading ? "Creando cuenta..." : "Crear cuenta gratis"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-faro-slate">
            ¿Ya tienes una cuenta?{" "}
            <Link
              href="/auth/login"
              className="font-bold text-faro-cobalt hover:underline"
            >
              Inicia sesión
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
