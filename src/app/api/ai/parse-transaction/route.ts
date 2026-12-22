import { NextResponse } from "next/server";
import type { LinkedMethod, ParsedTransactionAI, TransactionType } from "@/lib/types";

interface AccountContextItem {
  id: string;
  name: string;
  type: string;
  is_default: boolean;
  linked_methods?: LinkedMethod[];
}

interface ParseRequestBody {
  text?: string;
  categories?: string[];
  accounts?: string[];
  accountDetails?: AccountContextItem[];
}

function resolveAccountFromText(
  text: string,
  accountDetails: AccountContextItem[]
): { id: string | null; name: string } {
  const lower = text.toLowerCase();
  const defaultAcc =
    accountDetails.find((a) => a.is_default) || accountDetails[0] || null;

  // 1. Direct match by account name
  const directMatch = accountDetails.find((a) =>
    lower.includes(a.name.toLowerCase())
  );
  if (directMatch) return { id: directMatch.id, name: directMatch.name };

  // 2. Match by linked payment method (yape, plin, debit)
  if (/\byape\b/i.test(lower)) {
    const byLinked = accountDetails.find((a) =>
      a.linked_methods?.includes("yape")
    );
    if (byLinked) return { id: byLinked.id, name: byLinked.name };
    const byName = accountDetails.find((a) => /yape/i.test(a.name));
    if (byName) return { id: byName.id, name: byName.name };
  }

  if (/\bplin\b/i.test(lower)) {
    const byLinked = accountDetails.find((a) =>
      a.linked_methods?.includes("plin")
    );
    if (byLinked) return { id: byLinked.id, name: byLinked.name };
    const byName = accountDetails.find((a) => /plin/i.test(a.name));
    if (byName) return { id: byName.id, name: byName.name };
  }

  if (/(d[eé]bito|tarjeta de d[eé]bito)/i.test(lower)) {
    const byLinked = accountDetails.find((a) =>
      a.linked_methods?.includes("debit")
    );
    if (byLinked) return { id: byLinked.id, name: byLinked.name };
    const byType = accountDetails.find((a) => a.type === "debit");
    if (byType) return { id: byType.id, name: byType.name };
  }

  // 3. Match credit card keywords
  if (/(cr[eé]dito|visa|mastercard|amex|\btc\b)/i.test(lower)) {
    const card = accountDetails.find(
      (a) => a.type === "credit_card" || a.type === "credit"
    );
    if (card) return { id: card.id, name: card.name };
  }

  // 4. Match cash keywords
  if (/(efectivo|cash|billete|moneda)/i.test(lower)) {
    const cash = accountDetails.find((a) => a.type === "cash");
    if (cash) return { id: cash.id, name: cash.name };
  }

  // 5. No account/method specified -> automatically use is_default = true account
  if (defaultAcc) {
    return { id: defaultAcc.id, name: defaultAcc.name };
  }

  return { id: null, name: "Efectivo" };
}

function localFallbackParse(
  text: string,
  categories: string[],
  accountDetails: AccountContextItem[]
): ParsedTransactionAI {
  const lower = text.toLowerCase();
  const amountMatch = text.match(/(\d+(?:[.,]\d{1,2})?)/);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(",", ".")) : 0;

  const isIncome = /(cobr|sueldo|salario|ingres|pagaron|recib|bono|freelance|venta)/i.test(
    lower
  );
  const isTransfer = /(transfer|pas[eé] dinero|recargu[eé]|envi[eé] a mi|pagu[eé] mi tarjeta)/i.test(
    lower
  );
  const type: TransactionType = isIncome
    ? "income"
    : isTransfer
    ? "transfer"
    : "expense";

  let category = categories[0] || "Alimentación";
  const matchCat = (regex: RegExp, fallbackKeyword: string) => {
    if (!regex.test(lower)) return false;
    const found = categories.find((c) =>
      c.toLowerCase().includes(fallbackKeyword.toLowerCase())
    );
    category = found || fallbackKeyword;
    return true;
  };

  if (type === "expense") {
    matchCat(/(almuerz|cen|desayun|caf[eé]|restaur|comid|super|mercado|pizza|pollo|pan|men[uú])/i, "Alimentación") ||
      matchCat(/(uber|taxi|bus|metro|pasaje|gasolina|combust|cabify|indrive)/i, "Transporte") ||
      matchCat(/(alquiler|renta|depa|casa|mueble|limpieza|hogar)/i, "Hogar") ||
      matchCat(/(cine|netflix|spotify|bar|concierto|juego|salida|fiesta)/i, "Entretenimiento") ||
      matchCat(/(luz|agua|internet|celular|tel[eé]fono|recibo|plan|gas)/i, "Servicios") ||
      matchCat(/(ahorr|dpf|fondo|inversi[oó]n)/i, "Ahorro");
  }

  const resolvedAcc = resolveAccountFromText(text, accountDetails);

  return {
    amount,
    type,
    category,
    account: resolvedAcc.name,
    account_id: resolvedAcc.id,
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

    const accountDetails: AccountContextItem[] =
      body.accountDetails?.length
        ? body.accountDetails
        : (body.accounts || ["Efectivo"]).map((name, idx) => ({
            id: "",
            name,
            type: "cash",
            is_default: idx === 0,
            linked_methods: [],
          }));

    if (!text) {
      return NextResponse.json(
        { error: "Escribe un movimiento para analizarlo." },
        { status: 400 }
      );
    }

    const defaultAcc =
      accountDetails.find((a) => a.is_default) || accountDetails[0] || null;

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const prompt = `Eres el motor financiero de FARO (app de finanzas personales).
Analiza la frase del usuario y devuelve ÚNICAMENTE un JSON válido (sin markdown, sin texto adicional) con estas 6 claves exactas:
- "amount": número positivo (float) con el monto mencionado (0 si no hay monto).
- "type": "expense", "income" o "transfer".
- "category": el nombre más cercano de esta lista de categorías del usuario: ${JSON.stringify(categories)}.
- "account_id": el "id" exacto de la cuenta correspondiente de esta lista del usuario: ${JSON.stringify(accountDetails)}.
  REGLAS DE CUENTA (MUY IMPORTANTES):
  1) Si el usuario menciona un medio de pago vinculado (ej. "con Yape", "con Plin", "con débito"), busca qué cuenta tiene ese valor ("yape", "plin" o "debit") en su arreglo "linked_methods" y devuelve su "id".
  2) Si el usuario menciona el nombre o tipo de una cuenta (ej. "tarjeta de crédito", "efectivo", "BCP"), devuelve el "id" de esa cuenta.
  3) Si el usuario NO especifica ninguna cuenta ni medio de pago (ej. "Gasté 15 en café"), devuelve el "id" de la cuenta que tiene "is_default": true (${defaultAcc ? `"${defaultAcc.id}"` : "null"}).
- "account": el "name" de la cuenta elegida.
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

          // Verify returned account_id belongs to the user's accounts; otherwise fallback deterministically
          const matchedAcc =
            accountDetails.find((a) => a.id && a.id === parsed.account_id) ||
            accountDetails.find(
              (a) =>
                parsed.account &&
                a.name.toLowerCase() === String(parsed.account).toLowerCase()
            );

          const resolvedAcc = matchedAcc
            ? { id: matchedAcc.id, name: matchedAcc.name }
            : resolveAccountFromText(text, accountDetails);

          const result: ParsedTransactionAI = {
            amount: Number(parsed.amount) || 0,
            type: parsedType,
            category: String(parsed.category || categories[0]),
            account: resolvedAcc.name,
            account_id: resolvedAcc.id,
            description: String(parsed.description || text).slice(0, 80),
            source: "gemini",
          };
          return NextResponse.json(result);
        }
      } catch {
        // Fallback determinístico si Gemini falla o excede tiempo
      }
    }

    return NextResponse.json(
      localFallbackParse(text, categories, accountDetails)
    );
  } catch {
    return NextResponse.json(
      { error: "No pudimos procesar tu texto. Intenta nuevamente." },
      { status: 500 }
    );
  }
}
