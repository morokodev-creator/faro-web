"use client";

import React, { useState } from "react";
import { Check, Edit3, Loader2, Mic, MicOff, Send, Sparkles } from "lucide-react";
import { useFaro } from "@/context/FaroContext";
import { cn, formatCurrency, getCategoryVisual } from "@/lib/format";
import type { ParsedTransactionAI } from "@/lib/types";

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function AiQuickInput() {
  const {
    accounts,
    defaultAccount,
    categories,
    addTransaction,
    setQuickAddDraft,
    setQuickAddOpen,
  } = useFaro();

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [listening, setListening] = useState(false);
  const [preview, setPreview] = useState<ParsedTransactionAI | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const matchCategoryId = (name: string) => {
    const lower = name.toLowerCase();
    const exact = categories.find((c) => c.name.toLowerCase() === lower);
    if (exact) return exact.id;
    const partial = categories.find(
      (c) =>
        c.name.toLowerCase().includes(lower) ||
        lower.includes(c.name.toLowerCase())
    );
    return partial?.id || categories[0]?.id || null;
  };

  const matchAccountId = (
    name: string,
    explicitId?: string | null
  ): string => {
    if (explicitId && accounts.some((a) => a.id === explicitId)) {
      return explicitId;
    }
    const lower = name.toLowerCase();
    const exact = accounts.find((a) => a.name.toLowerCase() === lower);
    if (exact) return exact.id;
    const partial = accounts.find(
      (a) =>
        a.name.toLowerCase().includes(lower) ||
        lower.includes(a.name.toLowerCase())
    );
    return partial?.id || defaultAccount?.id || accounts[0]?.id || "";
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    setLoading(true);
    setFeedback(null);
    setPreview(null);

    try {
      const res = await fetch("/api/ai/parse-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          categories: categories.map((c) => c.name),
          accounts: accounts.map((a) => a.name),
          accountDetails: accounts.map((a) => ({
            id: a.id,
            name: a.name,
            type: a.type,
            is_default: a.is_default,
            linked_methods: a.linked_methods,
          })),
        }),
      });
      if (!res.ok) throw new Error("Parse failed");
      const data = (await res.json()) as ParsedTransactionAI;
      if (data.amount <= 0) {
        setFeedback({
          type: "err",
          text: "No detectamos un monto claro. Ejemplo: 'Gasté 35 en almuerzo con Yape'.",
        });
      } else {
        setPreview(data);
      }
    } catch {
      setFeedback({
        type: "err",
        text: "No pudimos analizar tu mensaje. Intenta nuevamente.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveDirectly = async () => {
    if (!preview) return;
    const accountId = matchAccountId(preview.account, preview.account_id);
    if (!accountId) {
      setFeedback({
        type: "err",
        text: "Primero crea al menos una cuenta para guardar el movimiento.",
      });
      return;
    }

    setSaving(true);
    const res = await addTransaction({
      amount: preview.amount,
      type: preview.type,
      category_id:
        preview.type === "expense" ? matchCategoryId(preview.category) : null,
      account_id: accountId,
      description: preview.description,
    });
    setSaving(false);

    if (res.error) {
      setFeedback({ type: "err", text: res.error });
      return;
    }

    setPreview(null);
    setInput("");
    setFeedback({
      type: "ok",
      text: "¡Movimiento guardado en Supabase y saldo actualizado!",
    });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handlePrefillModal = () => {
    if (!preview) return;
    setQuickAddDraft({
      amount: preview.amount,
      type: preview.type,
      category_id:
        preview.type === "expense" ? matchCategoryId(preview.category) : null,
      account_id: matchAccountId(preview.account, preview.account_id),
      description: preview.description,
    });
    setPreview(null);
    setQuickAddOpen(true);
  };

  const handleVoice = () => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) {
      setFeedback({
        type: "err",
        text: "Tu navegador no soporta dictado por voz. Escribe tu gasto directamente.",
      });
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "es-PE";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    setFeedback(null);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || "";
      if (transcript) setInput(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const previewVisual = preview ? getCategoryVisual(preview.category) : null;
  const matchedAccountName = preview
    ? accounts.find(
        (a) => a.id === matchAccountId(preview.account, preview.account_id)
      )?.name || preview.account
    : "";

  return (
    <section className="bg-white rounded-3xl p-5 shadow-faro-card border border-slate-100">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-faro-cobalt-light text-faro-cobalt flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-faro-navy">
              Registro con IA (Gemini + Voz)
            </h3>
            <p className="text-[11px] text-slate-500">
              Escribe como hablas y Faro lo estructura y guarda en Supabase
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleAnalyze} className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Ej. "Gasté 35 en almuerzo con Yape"'
            className="w-full pl-3.5 pr-11 py-3 rounded-2xl border border-slate-200 bg-faro-bg/70 text-sm text-faro-ink placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-faro-cobalt/30 focus:border-faro-cobalt transition"
          />
          <button
            type="button"
            onClick={handleVoice}
            title="Dictar por voz"
            className={cn(
              "absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center transition",
              listening
                ? "bg-faro-red text-white animate-pulse"
                : "text-slate-400 hover:text-faro-navy hover:bg-slate-200/70"
            )}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        </div>

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="h-11 px-4 rounded-2xl bg-faro-navy hover:bg-faro-navy-light text-white font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50 shrink-0"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Analizar</span>
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5 mt-2.5">
        {[
          "Gasté 35 en almuerzo con Efectivo",
          "Pagué 18 de Uber con Yape",
          "Cobré 2500 de sueldo",
        ].map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setInput(example)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-faro-cream text-faro-slate hover:text-faro-navy transition"
          >
            {example}
          </button>
        ))}
      </div>

      {preview && previewVisual && (
        <div className="mt-4 rounded-2xl bg-faro-cream/70 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base">{previewVisual.emoji}</span>
              <span className="text-sm font-extrabold text-faro-navy tabular-money">
                {preview.type === "income" ? "+" : "-"}
                {formatCurrency(preview.amount)}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white text-faro-navy">
                {preview.type === "income" ? "Ingreso" : preview.category}
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                ({preview.source === "gemini" ? "Gemini AI" : "Parser local"})
              </span>
            </div>
            <p className="text-xs text-faro-slate">
              {preview.description} · <strong>{matchedAccountName}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrefillModal}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-faro-navy hover:bg-slate-50 flex items-center gap-1 transition"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveDirectly}
              className="px-3.5 py-2 rounded-xl bg-faro-amber hover:bg-faro-amber-dark text-faro-navy font-extrabold text-xs flex items-center gap-1 transition disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              Guardar
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <p
          className={`mt-3 text-xs font-semibold ${
            feedback.type === "ok" ? "text-faro-emerald" : "text-faro-red"
          }`}
        >
          {feedback.text}
        </p>
      )}
    </section>
  );
}
