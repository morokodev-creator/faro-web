import { NextResponse } from "next/server";
import type { ParsedTransactionAI, TransactionType } from "@/lib/types";

export const runtime = "edge";

interface ParseRequestBody {
  text?: string;
  categories?: string[];
  accounts?: string[];
}

function localFallbackParse(
  text: string,
  categories: string[],
  accounts: string[]
): ParsedTransactionAI {
  const lower = text.toLowerCase();
  const amountMatch = text.match(/(\d+(?:[.,]\d{1,2})?)/);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(",", ".")) : 0;

  const isIncome = /(cobr|sueldo|salario|ingres|pagaron|recib|bono|freelance|venta)/i.test(
    lower
  );
  const isTransfer = /(transfer|pas[eé] dinero|recargu[eé]|envi[eé] a mi)/i.test(lower);
  const type: TransactionType = isIncome
    ? "income"
    : isTransfer
    ? "transfer"
    : "expense";

  // Match category
  let category = categories[0] || "Alimentación";
  const matchCat = (regex: RegExp, fallbackKeyword: string) => {
    if (!regex.test(lower)) return false;
    const found = categories.find((c) =>
      c.toLowerCase().includes(fallbackKeyword.toLowerCase())
    );
    if (found) {
      category = found;
      return true;
    }
    category = fallbackKeyword;
    return true;
  };

  if (type === "expense") {
    matchCat(/(almuerz|cen|desayun|caf|restaur|comid|super|mercado|pizza|pollo|pan|men[uú])/i, "Alimentación") ||
      matchCat(/(uber|taxi|bus|metro|pasaje|gasolina|combust|cabify|indrive)/i, "Transporte") ||
      matchCat(/(alquiler|renta|depa|casa|mueble|limpieza|hogar)/i, "Hogar") ||
      matchCat(/(cine|netflix|spotify|bar|concierto|juego|salida|fiesta)/i, "Entretenimiento") ||
      matchCat(/(luz|agua|internet|celular|tel[eé]fono|recibo|plan|gas)/i, "Servicios") ||
      matchCat(/(ahorr|dpf|fondo|inversi[oó]n)/i, "Ahorro");
  }

  // Match account
  let account = accounts[0] || "Efectivo";
  const directAccountMatch = accounts.find((a) =>
    lower.includes(a.toLowerCase())
  );
  if (directAccountMatch) {
    account = directAccountMatch;
  } else if (/(yape|plin|billetera)/i.test(lower)) {
    account =
      accounts.find((a) => /(yape|plin|billetera)/i.test(a)) || "Yape";
  } else if (/(cr[eé]dito|visa|mastercard|tc\b)/i.test(lower)) {
    account =
      accounts.find((a) => /(cr[eé]dito|visa|mastercard)/i.test(a)) ||
      "Tarjeta de Crédito";
  } else if (/(d[eé]bito|bcp|interbank|bbva|scotiabank)/i.test(lower)) {
    account =
      accounts.find((a) => /(d[eé]bito|bcp|interbank|bbva)/i.test(a)) ||
      "Débito";
  } else if (/(efectivo|cash)/i.test(lower)) {
    account = accounts.find((a) => /efectivo/i.test(a)) || "Efectivo";
  }

  return {
    amount,
    type,
    category,
    account,
    description: text.trim().slice(0, 80),
    source: "local-fallback",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ParseRequestBody;
    const text = (body.text || "").trim();
    const categories = body.categories?.length
      ? body.categories
      : ["Alimentación", "Transporte", "Hogar", "Entretenimiento", "Servicios", "Ahorro"];
    const accounts = body.accounts?.length ? body.accounts : ["Efectivo"];

    if (!text) {
      return NextResponse.json(
        { error: "Escribe un movimiento para analizarlo." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt = `Eres el motor financiero de FARO (app de finanzas personales).
Analiza la frase del usuario y devuelve ÚNICAMENTE un JSON válido (sin markdown, sin texto adicional) con estas 5 claves exactas:
- "amount": número positivo (float) con el monto mencionado (0 si no hay monto).
- "type": "expense", "income" o "transfer".
- "category": el nombre más cercano de esta lista de categorías del usuario: ${JSON.stringify(categories)}.
- "account": el nombre más cercano de esta lista de cuentas del usuario: ${JSON.stringify(accounts)} (si menciona una cuenta que no está en la lista, devuelve el nombre mencionado como "Yape" o "Tarjeta de Crédito").
- "description": descripción corta, limpia y capitalizada (máximo 50 caracteres).

Frase del usuario: "${text}"`;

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
                temperature: 0.1,
                responseMimeType: "application/json",
              },
            }),
            signal: AbortSignal.timeout(8000),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const rawText: string =
            data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const cleaned = rawText.replace(/```json|```/g, "").trim();
          const parsed = JSON.parse(cleaned);

          const parsedType: TransactionType =
            parsed.type === "income"
              ? "income"
              : parsed.type === "transfer"
              ? "transfer"
              : "expense";

          const result: ParsedTransactionAI = {
            amount: Number(parsed.amount) || 0,
            type: parsedType,
            category: String(parsed.category || categories[0]),
            account: String(parsed.account || accounts[0]),
            description: String(parsed.description || text).slice(0, 80),
            source: "gemini",
          };
          return NextResponse.json(result);
        }
      } catch {
        // Fallback determinístico si Gemini falla o excede tiempo
      }
    }

    return NextResponse.json(localFallbackParse(text, categories, accounts));
  } catch {
    return NextResponse.json(
      { error: "No pudimos procesar tu texto. Intenta nuevamente." },
      { status: 500 }
    );
  }
}
