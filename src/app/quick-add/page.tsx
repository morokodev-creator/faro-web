"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Zap } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { QuickAddForm } from "@/components/QuickAddForm";
import { AiQuickInput } from "@/components/dashboard/AiQuickInput";

export default function QuickAddPage() {
  const router = useRouter();

  return (
    <AppShell>
      <div className="max-w-xl mx-auto space-y-5">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-faro-amber-dark mb-1">
            <Zap className="w-3.5 h-3.5" />
            Registro en menos de 5 segundos
          </div>
          <h1 className="text-2xl font-extrabold text-faro-navy tracking-tight">
            Nuevo Movimiento
          </h1>
          <p className="text-xs text-faro-slate mt-0.5">
            Elige el modo de 1 toque o dicta tu gasto con FARO IA.
          </p>
        </div>

        <AiQuickInput />

        <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-faro-card border border-slate-100">
          <h2 className="text-sm font-extrabold text-faro-navy mb-4">
            Registro manual rápido
          </h2>
          <QuickAddForm onSuccess={() => router.push("/dashboard")} />
        </div>
      </div>
    </AppShell>
  );
}
