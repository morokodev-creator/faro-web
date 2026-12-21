"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { getFriendlyAuthError } from "@/lib/auth-errors";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/reset-password`
          : undefined;

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo }
      );

      if (resetError) {
        setError(getFriendlyAuthError(resetError.message));
        return;
      }

      setSent(true);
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
            Recuperar contraseña
          </h1>
          <p className="text-xs text-faro-slate mb-6">
            Te enviaremos un enlace seguro a tu correo para que elijas una nueva contraseña.
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-faro-red-light border border-red-200 px-3.5 py-2.5 text-xs text-faro-red font-medium">
              {error}
            </div>
          )}

          {sent ? (
            <div className="space-y-4">
              <div className="rounded-2xl bg-faro-emerald-light border border-emerald-200 p-4 text-xs text-faro-emerald flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">¡Enlace enviado!</p>
                  <p className="mt-1 leading-relaxed">
                    Revisa tu correo <strong>{email}</strong> (incluyendo spam) y haz clic en el enlace para crear tu nueva contraseña.
                  </p>
                </div>
              </div>
              <Link
                href="/auth/login"
                className="w-full py-3 rounded-xl bg-faro-navy hover:bg-faro-navy-light text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver a iniciar sesión
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
              >
                {loading ? "Enviando enlace..." : "Enviar enlace de recuperación"}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-center">
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-cobalt hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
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
