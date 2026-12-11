import { NextResponse } from "next/server";

export const runtime = "edge";

interface SummaryRequest {
  monthlyIncome: number;
  monthlyExpenses: number;
  freeToSpend: number;
  expenseRatio: number;
  savingsGoalPercent: number;
  topCategory?: { label: string; amount: number };
}

function buildLocalSummary(data: SummaryRequest): string {
  const { monthlyIncome, monthlyExpenses, freeToSpend, expenseRatio, savingsGoalPercent, topCategory } =
    data;
  const savedPercent = Math.max(0, 100 - expenseRatio);
  const topLine = topCategory
    ? ` Tu mayor foco de gasto actual es ${topCategory.label} (S/ ${topCategory.amount.toFixed(2)}).`
    : "";

  if (expenseRatio <= 70) {
    return `¡Excelente pulso financiero! Has utilizado el ${expenseRatio}% de tus ingresos del periodo (S/ ${monthlyExpenses.toFixed(2)} de S/ ${monthlyIncome.toFixed(2)}), manteniendo un margen saludable de ahorro estimado del ${savedPercent}% frente a tu meta del ${savingsGoalPercent}%.${topLine} Te quedan S/ ${Math.max(0, freeToSpend).toFixed(2)} libres para gastar sin comprometer tus objetivos; considera mover el excedente a una cuenta con TREA > 6% en la Guía de Ahorros.`;
  }

  if (expenseRatio <= 80) {
    return `Vas en zona de equilibrio, pero cerca del límite de la regla 80/20: llevas gastado el ${expenseRatio}% de tus ingresos (S/ ${monthlyExpenses.toFixed(2)}).${topLine} Aún cuentas con S/ ${Math.max(0, freeToSpend).toFixed(2)} libres para el resto del periodo. Prioriza gastos esenciales esta semana para proteger tu meta de ahorro del ${savingsGoalPercent}%.`;
  }

  return `Atención: tus gastos superaron el umbral del 80% (${expenseRatio}% de tus ingresos, S/ ${monthlyExpenses.toFixed(2)} en total).${topLine} Para recuperar el control antes del cierre de mes, revisa tus presupuestos variables y pausa compras no urgentes con tarjeta de crédito.`;
}

export async function POST(request: Request) {
  try {
    const data = (await request.json()) as SummaryRequest;
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const prompt = `Eres FARO, un asesor financiero personal cercano, claro y motivador (sin jerga técnica pesada, español neutro/Perú, moneda S/).
Redacta UN SOLO párrafo humano y accionable (máximo 65 palabras) resumiendo el balance del cierre del periodo del usuario:
- Ingresos del periodo: S/ ${data.monthlyIncome.toFixed(2)}
- Gastos totales: S/ ${data.monthlyExpenses.toFixed(2)} (${data.expenseRatio}% del ingreso)
- Libre para gastar: S/ ${data.freeToSpend.toFixed(2)}
- Meta de ahorro (Regla 80/20): ${data.savingsGoalPercent}%
- Categoría con mayor gasto: ${data.topCategory ? `${data.topCategory.label} (S/ ${data.topCategory.amount.toFixed(2)})` : "Sin datos"}

Incluye una recomendación concreta y positiva.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.5,
                maxOutputTokens: 180,
              },
            }),
            signal: AbortSignal.timeout(7000),
          }
        );

        if (res.ok) {
          const json = await res.json();
          const summary: string =
            json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
          if (summary) {
            return NextResponse.json({ summary, source: "gemini" });
          }
        }
      } catch {
        // fallback below
      }
    }

    return NextResponse.json({
      summary: buildLocalSummary(data),
      source: "local-fallback",
    });
  } catch {
    return NextResponse.json(
      { error: "No se pudo generar el resumen." },
      { status: 500 }
    );
  }
}
