"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Lock, Mail } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { ensureUserInitialized } from "@/lib/supabase-onboarding";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message);
        return;
      }

      if (data.user) {
        await ensureUserInitialized(supabase, data.user);
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("No se pudo conectar con Supabase Auth. Verifica tu conexión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-faro-bg flex flex-col justify-between px-4 py-8 sm:py-12">
      <div className="w-full max-w-md mx-auto">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-52 rounded-2xl bg-white px-4 py-3 border border-slate-100 mb-3">
            <img
              src="/faro-logo-wide.png"
              alt="FARO — Guía Financiera"
              className="w-full h-auto object-contain"
            />
          </div>
          <p className="text-sm text-faro-slate mt-1 max-w-xs">
            Ilumina tus decisiones financieras con claridad, regla 80/20 y asistencia IA.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-faro-card border border-slate-100 p-6 sm:p-8">
          <h2 className="text-lg font-bold text-faro-ink mb-1">Iniciar sesión</h2>
          <p className="text-xs text-faro-slate mb-6">
            Ingresa con tu correo y contraseña para acceder a tus cuentas reales.
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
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
                Contraseña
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
              className="w-full py-3.5 rounded-xl bg-faro-navy hover:bg-faro-navy-light text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {loading ? "Ingresando..." : "Entrar a mi Faro"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-slate-100 text-center">
            <p className="text-xs text-faro-slate">
              ¿Aún no tienes cuenta?{" "}
              <Link
                href="/auth/signup"
                className="font-bold text-faro-cobalt hover:underline"
              >
                Crear cuenta gratis
              </Link>
            </p>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400 mt-8 flex items-center justify-center gap-1.5">
        <Compass className="w-3.5 h-3.5 text-faro-amber" />
        Protegido con Supabase Auth · FARO
      </p>
    </div>
  );
}
