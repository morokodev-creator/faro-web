"use client";

import React from "react";
import { X } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { QuickAddForm } from "./QuickAddForm";

export function QuickAddModal() {
  const { quickAddOpen, setQuickAddOpen, quickAddDraft, setQuickAddDraft } =
    useFaro();

  if (!quickAddOpen) return null;

  const handleClose = () => {
    setQuickAddOpen(false);
    setQuickAddDraft(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-faro-navy-dark/60 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-faro-elevated p-5 sm:p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-extrabold text-faro-navy">
              Registro ultra rápido
            </h2>
            <p className="text-[11px] text-slate-500">
              Guarda tu gasto, ingreso o transferencia directo en Supabase
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-faro-slate transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <QuickAddForm
          key={quickAddDraft ? JSON.stringify(quickAddDraft) : "new"}
          initialDraft={quickAddDraft}
          onSuccess={handleClose}
        />
      </div>
    </div>
  );
}
